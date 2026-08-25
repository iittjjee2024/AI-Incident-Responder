import express from "express";
import { WebSocketServer } from "ws";
import { createServer } from "http";
import { config } from "dotenv";
import { v4 as uuid } from "uuid";
import type {
  Incident,
  TimelineEntry,
  ApprovalRequest,
  ApprovalResponse,
  AgentSession,
  WSEvent,
} from "@incident-responder/shared";
import { TrueForgeBridge } from "./trueforge-bridge.js";
import { notifyIncidentDetected, notifyIncidentResolved, notifyIncidentEscalated } from "./notifications.js";

config();

const app = express();
app.use(express.json());

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

const incidents: Map<string, Incident> = new Map();
const sessions: Map<string, AgentSession> = new Map();
const pendingApprovals: Map<string, ApprovalRequest> = new Map();

const trueforgeBridge = new TrueForgeBridge({
  broadcast,
  getIncident: (id) => incidents.get(id),
  updateIncident: (id, updates) => {
    const incident = incidents.get(id);
    if (incident) {
      Object.assign(incident, updates);
      broadcast({ type: "incident_update", data: incident });
    }
  },
  addTimelineEntry: (incidentId, entry) => addTimelineEntry(incidentId, entry),
  addApprovalRequest: (incidentId, request) => {
    pendingApprovals.set(request.id, request);
    broadcast({ type: "approval_request", data: { incidentId, request } });
  },
});

const useTrueForge = trueforgeBridge.isConnected;

function broadcast(event: WSEvent) {
  const data = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(data);
    }
  }
}

function addTimelineEntry(incidentId: string, entry: TimelineEntry) {
  const incident = incidents.get(incidentId);
  if (incident) {
    incident.timeline.push(entry);
    broadcast({ type: "timeline_entry", data: { incidentId, entry } });
    broadcast({ type: "incident_update", data: incident });
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/incidents", (_req, res) => {
  res.json(Array.from(incidents.values()));
});

app.get("/api/metrics/:service", (req, res) => {
  const service = req.params.service;
  const minutes = parseInt(req.query.minutes as string) || 60;
  const now = Date.now();
  const isAffected = service === "payment-gateway";

  const generatePoints = (base: number, spikeMultiplier?: number) => {
    const points = [];
    for (let i = minutes; i >= 0; i--) {
      const ts = new Date(now - i * 60_000).toISOString();
      let value = base + (Math.random() - 0.5) * base * 0.1;
      if (spikeMultiplier && i <= 15) {
        value = base * spikeMultiplier + (Math.random() - 0.5) * base * 0.2;
      }
      points.push({ timestamp: ts, value: Math.max(0, Math.round(value * 100) / 100) });
    }
    return points;
  };

  res.json({
    service,
    errorRate: generatePoints(isAffected ? 0.5 : 0.3, isAffected ? 8 : undefined),
    latencyP99: generatePoints(isAffected ? 200 : 150, isAffected ? 4 : undefined),
    requestCount: generatePoints(1200),
  });
});

app.get("/api/incidents/:id", (req, res) => {
  const incident = incidents.get(req.params.id);
  if (!incident) return res.status(404).json({ error: "Incident not found" });
  res.json(incident);
});

app.post("/api/incidents", (req, res) => {
  const { title, severity, service, description } = req.body;

  const incident: Incident = {
    id: `inc-${uuid().slice(0, 8)}`,
    title: title || "Payment Gateway Error Rate Spike",
    severity: severity || "high",
    status: "detected",
    detectedAt: new Date().toISOString(),
    service: service || "payment-gateway",
    timeline: [
      {
        timestamp: new Date().toISOString(),
        type: "info",
        title: "Incident Detected",
        detail: description || "Error rate exceeded threshold (4.2% > 1.0%)",
      },
    ],
  };

  incidents.set(incident.id, incident);
  broadcast({ type: "incident_update", data: incident });

  notifyIncidentDetected(incident);

  if (useTrueForge) {
    const alertMessage = `Alert: ${incident.title}. Service: ${incident.service}. ${description || "Error rate exceeded threshold (4.2% > 1.0%)"}. Investigate and recommend remediation.`;
    trueforgeBridge.investigate(incident.id, alertMessage).catch((err) => {
      console.error("TrueForge investigation failed:", err);
      startInvestigation(incident.id);
    });
  } else {
    startInvestigation(incident.id);
  }

  res.status(201).json(incident);
});

app.post("/api/approvals/:requestId", (req, res) => {
  const { approved, respondedBy, reason } = req.body;
  const request = pendingApprovals.get(req.params.requestId);

  if (!request) return res.status(404).json({ error: "Approval request not found" });

  const response: ApprovalResponse = {
    requestId: req.params.requestId,
    approved: approved ?? false,
    respondedBy: respondedBy || "operator",
    respondedAt: new Date().toISOString(),
    reason,
  };

  pendingApprovals.delete(req.params.requestId);

  if (useTrueForge) {
    trueforgeBridge.respondToApproval(req.params.requestId, approved, reason).catch((err) => {
      console.error("TrueForge approval response failed:", err);
    });

    for (const [incidentId, incident] of incidents) {
      if (incident.status === "awaiting_approval") {
        broadcast({ type: "approval_response", data: { incidentId, response } });
        break;
      }
    }
  } else {
    for (const [incidentId, incident] of incidents) {
      if (incident.status === "awaiting_approval") {
        broadcast({ type: "approval_response", data: { incidentId, response } });

        if (approved) {
          handleApprovalGranted(incidentId, request);
        } else {
          handleApprovalDenied(incidentId, request, reason);
        }
        break;
      }
    }
  }

  res.json(response);
});

app.get("/api/approvals", (_req, res) => {
  res.json(Array.from(pendingApprovals.values()));
});

async function startInvestigation(incidentId: string) {
  const incident = incidents.get(incidentId);
  if (!incident) return;

  const session: AgentSession = {
    id: `session-${uuid().slice(0, 8)}`,
    incidentId,
    status: "active",
    startedAt: new Date().toISOString(),
    currentStep: "investigating",
  };
  sessions.set(session.id, session);
  broadcast({ type: "session_update", data: session });

  incident.status = "investigating";
  broadcast({ type: "incident_update", data: incident });

  await delay(1500);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "Querying Service Health",
    detail: "Checking health status across all services...",
    toolUsed: "monitoring.get_service_health",
  });

  await delay(2000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "Service Health Results",
    detail: "payment-gateway: DEGRADED (error rate 4.2%, latency 820ms). All other services healthy.",
    toolUsed: "monitoring.get_service_health",
  });

  await delay(1000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "info",
    title: "Spawning Sub-Agents",
    detail: "Starting parallel investigation: Metrics Sub-Agent + Logs Sub-Agent",
  });

  await delay(1500);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "[Metrics Agent] Fetching Payment Gateway Metrics",
    detail: "Querying error rate and latency time-series for the last 60 minutes...",
    toolUsed: "monitoring.get_service_metrics",
  });

  await delay(500);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "[Logs Agent] Searching Error Logs",
    detail: "Querying payment-gateway error logs from the last 20 minutes...",
    toolUsed: "logs.search_logs",
  });

  await delay(2000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "[Metrics Agent] Metrics Analysis",
    detail: "Error rate spiked from 0.5% to 4.2% approximately 15 minutes ago. P99 latency jumped from 200ms to 820ms at the same time.",
    toolUsed: "monitoring.get_service_metrics",
  });

  await delay(1500);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "[Metrics Agent] Checking Recent Deployments",
    detail: "Fetching deployment history for payment-gateway...",
    toolUsed: "monitoring.get_recent_deploys",
  });

  await delay(2000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "[Metrics Agent] Deploy Correlation Found",
    detail: 'Deploy deploy-001 (commit 4c21f8a) by alice@company.com was deployed 18 minutes ago. Message: "feat: increase checkout timeout from 5s to 10s". This aligns with the error spike starting ~15 minutes ago.',
    toolUsed: "monitoring.get_recent_deploys",
  });

  await delay(1500);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "[Logs Agent] Log Analysis Complete",
    detail: '45 error entries found. Top errors: "Connection timeout to downstream payment processor after 10000ms" (18 occurrences), "TCP connection pool exhausted: 50/50 connections in use" (12 occurrences). All logs reference deploy-001 metadata.',
    toolUsed: "logs.search_logs",
  });

  await delay(1000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "info",
    title: "Sub-Agents Complete",
    detail: "Both sub-agents have reported. Merging findings in main thread.",
  });

  await delay(1500);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "Running Correlation Analysis (Sandbox)",
    detail: "Executing correlation script between deploy timeline and error spike...",
    toolUsed: "monitoring.run_correlation_analysis",
  });

  await delay(2000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "investigation",
    title: "Sandbox Analysis Result",
    detail: "STRONG CORRELATION: Deploy deploy-001 (4c21f8a) deployed within 5 minutes of the error rate spike. The 8.4x increase strongly suggests this deploy caused the degradation.",
    toolUsed: "monitoring.run_correlation_analysis",
  });

  await delay(2000);
  incident.status = "diagnosed";
  incident.rootCause = "Deploy deploy-001 (4c21f8a) increased the checkout timeout from 5s to 10s. This doubled the time each connection is held, exhausting the connection pool (50 max). Downstream payment processor connections now timeout because no pool slots are available.";

  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "diagnosis",
    title: "Root Cause Identified",
    detail: incident.rootCause,
  });
  broadcast({ type: "incident_update", data: incident });

  await delay(1500);
  incident.proposedRemediation = "Roll back deploy deploy-001 (4c21f8a) on payment-gateway. This will restore the 5s timeout and free up the connection pool. Error rate should recover within 1-2 minutes after rollback completes.";
  incident.status = "awaiting_approval";

  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "proposal",
    title: "Remediation Proposed: Rollback Deploy",
    detail: incident.proposedRemediation,
    requiresApproval: true,
  });

  const approvalRequest: ApprovalRequest = {
    id: `approval-${uuid().slice(0, 8)}`,
    action: "rollback_deploy",
    description: `Roll back deploy deploy-001 (commit 4c21f8a) on payment-gateway`,
    risk: "high",
    reversible: false,
    context: "This will revert the checkout timeout change and restore normal connection pool behavior. The rollback itself cannot be undone without a new deployment.",
    requestedAt: new Date().toISOString(),
  };

  pendingApprovals.set(approvalRequest.id, approvalRequest);
  session.approvalPending = approvalRequest;
  session.currentStep = "awaiting_approval";

  broadcast({ type: "approval_request", data: { incidentId, request: approvalRequest } });
  broadcast({ type: "session_update", data: session });
  broadcast({ type: "incident_update", data: incident });
}

async function handleApprovalGranted(incidentId: string, request: ApprovalRequest) {
  const incident = incidents.get(incidentId);
  if (!incident) return;

  incident.status = "remediating";
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "approval",
    title: "Rollback Approved",
    detail: "Human operator approved the rollback. Executing...",
  });
  broadcast({ type: "incident_update", data: incident });

  await delay(2000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "action",
    title: "Executing Rollback",
    detail: "Rolling back deploy deploy-001 (4c21f8a) on payment-gateway...",
    toolUsed: "monitoring.rollback_deploy",
  });

  await delay(3000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "action",
    title: "Rollback Complete",
    detail: "Deploy deploy-001 has been rolled back. Previous version is now active on payment-gateway.",
    toolUsed: "monitoring.rollback_deploy",
  });

  await delay(2000);
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "verification",
    title: "Verifying Recovery",
    detail: "Checking error rate and latency metrics post-rollback...",
    toolUsed: "monitoring.get_service_metrics",
  });

  await delay(3000);
  incident.status = "resolved";
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "verification",
    title: "Incident Resolved",
    detail: "Error rate has dropped to 0.4% (within normal range). P99 latency is back to 195ms. Connection pool utilization is nominal. Incident resolved.",
    toolUsed: "monitoring.get_service_metrics",
  });

  incident.summary = "Payment gateway error spike caused by deploy-001 (4c21f8a) which doubled checkout timeout, exhausting the connection pool. Resolved by rollback after human approval.";
  broadcast({ type: "incident_update", data: incident });

  notifyIncidentResolved(incident);

  for (const session of sessions.values()) {
    if (session.incidentId === incidentId) {
      session.status = "completed";
      session.completedAt = new Date().toISOString();
      session.currentStep = "resolved";
      session.approvalPending = undefined;
      broadcast({ type: "session_update", data: session });
    }
  }
}

async function handleApprovalDenied(incidentId: string, request: ApprovalRequest, reason?: string) {
  const incident = incidents.get(incidentId);
  if (!incident) return;

  incident.status = "escalated";
  addTimelineEntry(incidentId, {
    timestamp: new Date().toISOString(),
    type: "approval",
    title: "Rollback Denied",
    detail: `Human operator denied the rollback. Reason: ${reason || "No reason provided"}. Escalating to on-call team.`,
  });
  broadcast({ type: "incident_update", data: incident });

  notifyIncidentEscalated(incident, reason);

  for (const session of sessions.values()) {
    if (session.incidentId === incidentId) {
      session.status = "completed";
      session.completedAt = new Date().toISOString();
      session.currentStep = "escalated";
      session.approvalPending = undefined;
      broadcast({ type: "session_update", data: session });
    }
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

wss.on("connection", (ws) => {
  ws.send(
    JSON.stringify({
      type: "initial_state",
      data: {
        incidents: Array.from(incidents.values()),
        sessions: Array.from(sessions.values()),
        pendingApprovals: Array.from(pendingApprovals.values()),
      },
    })
  );
});

const PORT = parseInt(process.env.AGENT_PORT || "3001", 10);
httpServer.listen(PORT, () => {
  console.log(`Incident Responder Agent server running on http://localhost:${PORT}`);
});
