export const SERVICES = [
  "checkout-service",
  "payment-gateway",
  "inventory-service",
  "user-auth",
  "notification-service",
  "api-gateway",
] as const;

export type ServiceName = (typeof SERVICES)[number];

export const AGENT_CONFIG = {
  maxInvestigationSteps: 10,
  approvalTimeoutMs: 300_000,
  sandboxTimeoutMs: 30_000,
  sessionPersistIntervalMs: 5_000,
} as const;

export const MCP_SERVERS = {
  monitoring: {
    name: "monitoring",
    description: "Query service metrics, error rates, and deployment history",
    port: 3002,
  },
  logs: {
    name: "logs",
    description: "Search and analyze application logs",
    port: 3003,
  },
} as const;
