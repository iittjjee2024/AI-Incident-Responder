import { TrueForgeClient, createTrueForgeClient, type TurnEventHandler } from "./trueforge-client.js";
import type {
  Incident,
  TimelineEntry,
  ApprovalRequest,
  WSEvent,
} from "@incident-responder/shared";
import type { TruefoundryGatewayApi } from "truefoundry-gateway-sdk";
import { v4 as uuid } from "uuid";

type ToolApprovalRequiredEvent = TruefoundryGatewayApi.ToolApprovalRequiredEvent;

export interface BridgeCallbacks {
  broadcast: (event: WSEvent) => void;
  getIncident: (id: string) => Incident | undefined;
  updateIncident: (id: string, updates: Partial<Incident>) => void;
  addTimelineEntry: (incidentId: string, entry: TimelineEntry) => void;
  addApprovalRequest: (incidentId: string, request: ApprovalRequest) => void;
}

export class TrueForgeBridge {
  private client: TrueForgeClient | null;
  private callbacks: BridgeCallbacks;
  private pendingToolCalls: Map<string, { incidentId: string; threadId: string; toolCallId: string }> = new Map();

  constructor(callbacks: BridgeCallbacks) {
    this.client = createTrueForgeClient();
    this.callbacks = callbacks;
  }

  get isConnected(): boolean {
    return this.client !== null;
  }

  async investigate(incidentId: string, alertMessage: string): Promise<void> {
    if (!this.client) {
      throw new Error("TrueForge not configured");
    }

    await this.client.createSession(incidentId);

    this.callbacks.updateIncident(incidentId, { status: "investigating" });

    const handler = this.createEventHandler(incidentId);

    await this.client.startInvestigation(incidentId, alertMessage, handler);
  }

  async respondToApproval(
    approvalId: string,
    approved: boolean,
    reason?: string
  ): Promise<void> {
    if (!this.client) {
      throw new Error("TrueForge not configured");
    }

    const pending = this.pendingToolCalls.get(approvalId);
    if (!pending) {
      throw new Error(`No pending tool call found for approval ${approvalId}`);
    }

    const { incidentId, threadId, toolCallId } = pending;
    this.pendingToolCalls.delete(approvalId);

    if (approved) {
      this.callbacks.updateIncident(incidentId, { status: "remediating" });
      this.callbacks.addTimelineEntry(incidentId, {
        timestamp: new Date().toISOString(),
        type: "approval",
        title: "Action Approved",
        detail: "Human operator approved the action. Agent is resuming execution.",
      });
    } else {
      this.callbacks.updateIncident(incidentId, { status: "escalated" });
      this.callbacks.addTimelineEntry(incidentId, {
        timestamp: new Date().toISOString(),
        type: "approval",
        title: "Action Denied",
        detail: `Human operator denied the action. Reason: ${reason || "Not provided"}`,
      });
    }

    const handler = this.createEventHandler(incidentId);
    await this.client.respondToApproval(incidentId, toolCallId, threadId, approved, reason, handler);
  }

  private createEventHandler(incidentId: string): TurnEventHandler {
    let accumulatedText = "";
    let currentThreadId = "main";

    return {
      onTurnCreated: (turnId: string) => {
        this.callbacks.addTimelineEntry(incidentId, {
          timestamp: new Date().toISOString(),
          type: "info",
          title: "Agent Turn Started",
          detail: `Turn ${turnId.slice(-6)} initiated`,
        });
      },

      onModelMessage: (text: string, threadId: string) => {
        if (text.trim()) {
          const entry = this.parseAgentMessage(text, threadId);
          this.callbacks.addTimelineEntry(incidentId, entry);
        }
      },

      onModelDelta: (delta: string, threadId: string) => {
        accumulatedText += delta;
        currentThreadId = threadId;
      },

      onToolCall: (toolName: string, args: string, threadId: string) => {
        const entry: TimelineEntry = {
          timestamp: new Date().toISOString(),
          type: "investigation",
          title: this.getToolCallTitle(toolName),
          detail: this.getToolCallDetail(toolName, args),
          toolUsed: toolName,
        };
        this.callbacks.addTimelineEntry(incidentId, entry);
      },

      onToolApprovalRequired: (event: ToolApprovalRequiredEvent) => {
        const approvalId = `approval-${uuid().slice(0, 8)}`;

        for (const toolCall of event.toolCalls) {
          this.pendingToolCalls.set(approvalId, {
            incidentId,
            threadId: event.threadId,
            toolCallId: toolCall.id,
          });
        }

        this.callbacks.updateIncident(incidentId, { status: "awaiting_approval" });

        const approvalRequest: ApprovalRequest = {
          id: approvalId,
          action: "tool_execution",
          description: `Agent wants to execute a destructive tool (requires approval)`,
          risk: "high",
          reversible: false,
          context: `TrueForge tool call requires human approval. Thread: ${event.threadId}`,
          requestedAt: new Date().toISOString(),
        };

        this.callbacks.addApprovalRequest(incidentId, approvalRequest);

        this.callbacks.addTimelineEntry(incidentId, {
          timestamp: new Date().toISOString(),
          type: "proposal",
          title: "Action Requires Approval",
          detail: "The agent wants to perform an irreversible action. Waiting for human approval.",
          requiresApproval: true,
        });
      },

      onThreadCreated: (threadId: string, parentThreadId: string | null) => {
        this.callbacks.addTimelineEntry(incidentId, {
          timestamp: new Date().toISOString(),
          type: "info",
          title: "Sub-agent Spawned",
          detail: `Parallel investigation thread started (${threadId.slice(-6)})${parentThreadId ? ` from parent ${parentThreadId.slice(-6)}` : ""}`,
        });
      },

      onTurnDone: (state: string) => {
        if (accumulatedText.trim()) {
          const entry = this.parseAgentMessage(accumulatedText, currentThreadId);
          this.callbacks.addTimelineEntry(incidentId, entry);
          accumulatedText = "";
        }

        if (state === "completed") {
          const incident = this.callbacks.getIncident(incidentId);
          if (incident && incident.status === "remediating") {
            this.callbacks.updateIncident(incidentId, { status: "resolved" });
            this.callbacks.addTimelineEntry(incidentId, {
              timestamp: new Date().toISOString(),
              type: "verification",
              title: "Incident Resolved",
              detail: "The agent has completed all actions and verified the resolution.",
            });
          }
        }
      },

      onError: (error: Error) => {
        this.callbacks.addTimelineEntry(incidentId, {
          timestamp: new Date().toISOString(),
          type: "info",
          title: "Agent Error",
          detail: `An error occurred: ${error.message}`,
        });
      },
    };
  }

  private getToolCallTitle(toolName: string): string {
    const titles: Record<string, string> = {
      "monitoring.get_service_health": "Querying Service Health",
      "monitoring.get_service_metrics": "Fetching Service Metrics",
      "monitoring.get_recent_deploys": "Checking Recent Deployments",
      "monitoring.rollback_deploy": "Executing Rollback",
      "monitoring.restart_service": "Restarting Service",
      "logs.search_logs": "Searching Error Logs",
      "logs.get_log_context": "Fetching Log Context",
      "logs.get_error_summary": "Getting Error Summary",
    };
    return titles[toolName] || `Calling ${toolName}`;
  }

  private getToolCallDetail(toolName: string, argsJson: string): string {
    try {
      const args = JSON.parse(argsJson);

      switch (toolName) {
        case "monitoring.get_service_metrics":
          return `Querying ${args.service} metrics for the last ${args.minutes || 60} minutes`;
        case "monitoring.get_recent_deploys":
          return args.service
            ? `Fetching deploys for ${args.service}`
            : "Fetching all recent deployments";
        case "monitoring.rollback_deploy":
          return `Rolling back deploy ${args.deployId}: ${args.reason}`;
        case "monitoring.restart_service":
          return `Restarting ${args.service}: ${args.reason}`;
        case "logs.search_logs":
          return `Searching logs: service=${args.service || "*"}, level=${args.level || "*"}, keyword="${args.keyword || ""}"`;
        case "logs.get_log_context":
          return `Getting full trace context for ${args.traceId}`;
        case "logs.get_error_summary":
          return `Getting error summary for last ${args.minutes || 30} minutes`;
        default:
          return `Executing with args: ${argsJson.slice(0, 100)}`;
      }
    } catch {
      return `Executing ${toolName}`;
    }
  }

  private parseAgentMessage(text: string, threadId: string): TimelineEntry {
    const lower = text.toLowerCase();

    if (lower.includes("root cause") || lower.includes("diagnosed") || lower.includes("the issue is")) {
      return {
        timestamp: new Date().toISOString(),
        type: "diagnosis",
        title: "Root Cause Analysis",
        detail: text,
      };
    }

    if (lower.includes("recommend") || lower.includes("propose") || lower.includes("should rollback") || lower.includes("remediation")) {
      return {
        timestamp: new Date().toISOString(),
        type: "proposal",
        title: "Remediation Proposed",
        detail: text,
      };
    }

    if (lower.includes("verified") || lower.includes("recovered") || lower.includes("resolved") || lower.includes("back to normal")) {
      return {
        timestamp: new Date().toISOString(),
        type: "verification",
        title: "Verification",
        detail: text,
      };
    }

    if (threadId !== "main") {
      return {
        timestamp: new Date().toISOString(),
        type: "investigation",
        title: `Sub-agent Analysis (${threadId.slice(-6)})`,
        detail: text,
      };
    }

    return {
      timestamp: new Date().toISOString(),
      type: "investigation",
      title: "Agent Analysis",
      detail: text,
    };
  }
}
