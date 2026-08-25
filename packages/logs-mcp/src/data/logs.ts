import type { LogEntry, LogSearchResult } from "@incident-responder/shared";

function generateLogs(): LogEntry[] {
  const now = Date.now();
  const logs: LogEntry[] = [];

  const healthyServices = ["checkout-service", "inventory-service", "user-auth", "api-gateway"];
  for (const service of healthyServices) {
    for (let i = 0; i < 20; i++) {
      const offset = Math.random() * 60 * 60_000;
      logs.push({
        timestamp: new Date(now - offset).toISOString(),
        level: Math.random() > 0.95 ? "warn" : "info",
        service,
        message: randomHealthyMessage(service),
        traceId: `trace-${service.slice(0, 3)}-${Math.random().toString(36).slice(2, 8)}`,
      });
    }
  }

  for (let i = 0; i < 10; i++) {
    const offset = 20 * 60_000 + Math.random() * 40 * 60_000;
    logs.push({
      timestamp: new Date(now - offset).toISOString(),
      level: "info",
      service: "payment-gateway",
      message: "Payment processed successfully",
      traceId: `trace-pay-${Math.random().toString(36).slice(2, 8)}`,
    });
  }

  const errorMessages = [
    "Connection timeout to downstream payment processor after 10000ms",
    "Request to /api/v1/charge exceeded timeout threshold",
    "Circuit breaker OPEN for payment-processor-client",
    "Retry exhausted: 3/3 attempts failed for payment confirmation",
    "TCP connection pool exhausted: 50/50 connections in use",
  ];

  for (let i = 0; i < 45; i++) {
    const offset = Math.random() * 15 * 60_000;
    const traceId = `trace-pay-err-${Math.random().toString(36).slice(2, 8)}`;
    logs.push({
      timestamp: new Date(now - offset).toISOString(),
      level: "error",
      service: "payment-gateway",
      message: errorMessages[Math.floor(Math.random() * errorMessages.length)],
      traceId,
      metadata: {
        deployId: "deploy-001",
        commitHash: "4c21f8a",
        timeout: "10000ms",
      },
    });
  }

  for (let i = 0; i < 8; i++) {
    const offset = 14 * 60_000 + Math.random() * 3 * 60_000;
    logs.push({
      timestamp: new Date(now - offset).toISOString(),
      level: "warn",
      service: "payment-gateway",
      message: "Response time elevated: 3200ms (threshold: 2000ms)",
      traceId: `trace-pay-warn-${Math.random().toString(36).slice(2, 8)}`,
    });
  }

  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

function randomHealthyMessage(service: string): string {
  const messages: Record<string, string[]> = {
    "checkout-service": [
      "Order created successfully",
      "Cart validation passed",
      "Shipping calculated for zone US-WEST",
    ],
    "inventory-service": [
      "Stock check: SKU-1234 available (qty: 47)",
      "Reservation created for order ord-789",
      "Inventory sync completed",
    ],
    "user-auth": [
      "Token refreshed for user u-3421",
      "Login successful",
      "Session validated",
    ],
    "api-gateway": [
      "Request routed to payment-gateway",
      "Rate limit check passed",
      "Health check passed",
    ],
  };
  const pool = messages[service] || ["Operation completed"];
  return pool[Math.floor(Math.random() * pool.length)];
}

let cachedLogs: LogEntry[] | null = null;
function getLogs(): LogEntry[] {
  if (!cachedLogs) {
    cachedLogs = generateLogs();
  }
  return cachedLogs;
}

export function searchLogs(params: {
  service?: string;
  level?: string;
  keyword?: string;
  minutes?: number;
  limit?: number;
}): LogSearchResult {
  const { service, level, keyword, minutes = 60, limit = 50 } = params;
  const cutoff = new Date(Date.now() - minutes * 60_000).toISOString();

  let entries = getLogs().filter((l) => l.timestamp >= cutoff);

  if (service) entries = entries.filter((l) => l.service === service);
  if (level) entries = entries.filter((l) => l.level === level);
  if (keyword) entries = entries.filter((l) => l.message.toLowerCase().includes(keyword.toLowerCase()));

  const totalCount = entries.length;
  entries = entries.slice(0, limit);

  return {
    entries,
    totalCount,
    query: `service=${service || "*"} level=${level || "*"} keyword="${keyword || ""}" last ${minutes}min`,
  };
}

export function getLogContext(traceId: string): { traceId: string; entries: LogEntry[] } {
  const entries = getLogs().filter((l) => l.traceId === traceId);
  return { traceId, entries };
}

export function getErrorSummary(minutes: number): {
  timeWindow: string;
  services: Record<string, { count: number; topErrors: { message: string; count: number }[] }>;
} {
  const cutoff = new Date(Date.now() - minutes * 60_000).toISOString();
  const errors = getLogs().filter((l) => l.level === "error" && l.timestamp >= cutoff);

  const grouped: Record<string, LogEntry[]> = {};
  for (const entry of errors) {
    if (!grouped[entry.service]) grouped[entry.service] = [];
    grouped[entry.service].push(entry);
  }

  const services: Record<string, { count: number; topErrors: { message: string; count: number }[] }> = {};
  for (const [service, entries] of Object.entries(grouped)) {
    const msgCounts: Record<string, number> = {};
    for (const e of entries) {
      msgCounts[e.message] = (msgCounts[e.message] || 0) + 1;
    }
    const topErrors = Object.entries(msgCounts)
      .map(([message, count]) => ({ message, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    services[service] = { count: entries.length, topErrors };
  }

  return { timeWindow: `last ${minutes} minutes`, services };
}
