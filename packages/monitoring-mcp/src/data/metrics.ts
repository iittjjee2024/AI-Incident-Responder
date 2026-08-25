import type { ServiceMetrics, DeployEvent } from "@incident-responder/shared";

function generateTimeSeries(
  minutes: number,
  baseValue: number,
  spikeStart?: number,
  spikeMultiplier?: number
): { timestamp: string; value: number }[] {
  const now = Date.now();
  const points: { timestamp: string; value: number }[] = [];

  for (let i = minutes; i >= 0; i--) {
    const ts = new Date(now - i * 60_000).toISOString();
    let value = baseValue + (Math.random() - 0.5) * baseValue * 0.1;

    if (spikeStart !== undefined && spikeMultiplier !== undefined && i <= spikeStart) {
      value = baseValue * spikeMultiplier + (Math.random() - 0.5) * baseValue * 0.2;
    }

    points.push({ timestamp: ts, value: Math.max(0, Math.round(value * 100) / 100) });
  }

  return points;
}

export function getServiceMetrics(service: string, minutes = 60): ServiceMetrics {
  const isAffected = service === "payment-gateway";

  return {
    service,
    errorRate: generateTimeSeries(
      minutes,
      isAffected ? 0.5 : 0.3,
      isAffected ? 15 : undefined,
      isAffected ? 8 : undefined
    ),
    latencyP99: generateTimeSeries(
      minutes,
      isAffected ? 200 : 150,
      isAffected ? 15 : undefined,
      isAffected ? 4 : undefined
    ),
    requestCount: generateTimeSeries(minutes, 1200),
  };
}

export function getRecentDeploys(): DeployEvent[] {
  const now = Date.now();

  return [
    {
      id: "deploy-001",
      service: "payment-gateway",
      commitHash: "4c21f8a",
      author: "alice@company.com",
      message: "feat: increase checkout timeout from 5s to 10s",
      deployedAt: new Date(now - 18 * 60_000).toISOString(),
      status: "success",
    },
    {
      id: "deploy-002",
      service: "api-gateway",
      commitHash: "b7e3d12",
      author: "bob@company.com",
      message: "chore: update rate limiting config",
      deployedAt: new Date(now - 45 * 60_000).toISOString(),
      status: "success",
    },
    {
      id: "deploy-003",
      service: "checkout-service",
      commitHash: "9a1cc4f",
      author: "carol@company.com",
      message: "fix: handle null shipping address",
      deployedAt: new Date(now - 2 * 3600_000).toISOString(),
      status: "success",
    },
    {
      id: "deploy-004",
      service: "payment-gateway",
      commitHash: "e52b1ff",
      author: "dave@company.com",
      message: "refactor: connection pool settings",
      deployedAt: new Date(now - 5 * 3600_000).toISOString(),
      status: "success",
    },
    {
      id: "deploy-005",
      service: "inventory-service",
      commitHash: "1d4f6e2",
      author: "eve@company.com",
      message: "feat: add stock reservation endpoint",
      deployedAt: new Date(now - 8 * 3600_000).toISOString(),
      status: "success",
    },
  ];
}

export function getServiceHealth(): Record<string, { status: string; errorRate: number; latency: number }> {
  return {
    "checkout-service": { status: "healthy", errorRate: 0.3, latency: 145 },
    "payment-gateway": { status: "degraded", errorRate: 4.2, latency: 820 },
    "inventory-service": { status: "healthy", errorRate: 0.1, latency: 90 },
    "user-auth": { status: "healthy", errorRate: 0.2, latency: 60 },
    "notification-service": { status: "healthy", errorRate: 0.4, latency: 200 },
    "api-gateway": { status: "healthy", errorRate: 0.5, latency: 50 },
  };
}
