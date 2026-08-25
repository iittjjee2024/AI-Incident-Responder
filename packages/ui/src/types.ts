export interface Incident {
  id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  status:
    | "detected"
    | "investigating"
    | "diagnosed"
    | "awaiting_approval"
    | "remediating"
    | "resolved"
    | "escalated";
  detectedAt: string;
  service: string;
  summary?: string;
  rootCause?: string;
  proposedRemediation?: string;
  timeline: TimelineEntry[];
}

export interface TimelineEntry {
  timestamp: string;
  type: "investigation" | "diagnosis" | "proposal" | "approval" | "action" | "verification" | "info";
  title: string;
  detail: string;
  toolUsed?: string;
  requiresApproval?: boolean;
}

export interface ApprovalRequest {
  id: string;
  action: string;
  description: string;
  risk: "low" | "medium" | "high" | "critical";
  reversible: boolean;
  context: string;
  requestedAt: string;
}

export interface AgentSession {
  id: string;
  incidentId: string;
  status: "active" | "paused" | "completed" | "failed";
  startedAt: string;
  completedAt?: string;
  currentStep: string;
  approvalPending?: ApprovalRequest;
}
