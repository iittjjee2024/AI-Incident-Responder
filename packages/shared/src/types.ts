import { z } from "zod";

export const IncidentSeverity = z.enum(["critical", "high", "medium", "low"]);
export type IncidentSeverity = z.infer<typeof IncidentSeverity>;

export const IncidentStatus = z.enum([
  "detected",
  "investigating",
  "diagnosed",
  "awaiting_approval",
  "remediating",
  "resolved",
  "escalated",
]);
export type IncidentStatus = z.infer<typeof IncidentStatus>;

export interface Incident {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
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

export interface MetricDataPoint {
  timestamp: string;
  value: number;
}

export interface ServiceMetrics {
  service: string;
  errorRate: MetricDataPoint[];
  latencyP99: MetricDataPoint[];
  requestCount: MetricDataPoint[];
}

export interface DeployEvent {
  id: string;
  service: string;
  commitHash: string;
  author: string;
  message: string;
  deployedAt: string;
  status: "success" | "failed" | "rolled_back";
}

export interface LogEntry {
  timestamp: string;
  level: "error" | "warn" | "info" | "debug";
  service: string;
  message: string;
  traceId?: string;
  metadata?: Record<string, string>;
}

export interface LogSearchResult {
  entries: LogEntry[];
  totalCount: number;
  query: string;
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

export interface ApprovalRequest {
  id: string;
  action: string;
  description: string;
  risk: "low" | "medium" | "high" | "critical";
  reversible: boolean;
  context: string;
  requestedAt: string;
}

export interface ApprovalResponse {
  requestId: string;
  approved: boolean;
  respondedBy: string;
  respondedAt: string;
  reason?: string;
}

export type WSEvent =
  | { type: "incident_update"; data: Incident }
  | { type: "timeline_entry"; data: { incidentId: string; entry: TimelineEntry } }
  | { type: "approval_request"; data: { incidentId: string; request: ApprovalRequest } }
  | { type: "approval_response"; data: { incidentId: string; response: ApprovalResponse } }
  | { type: "session_update"; data: AgentSession };
