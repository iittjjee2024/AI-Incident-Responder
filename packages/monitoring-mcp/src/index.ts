import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getServiceMetrics, getRecentDeploys, getServiceHealth } from "./data/metrics.js";
import { runCorrelationAnalysis, runCapacityAnalysis, generateIncidentReport } from "./sandbox-tools.js";

const server = new McpServer({
  name: "monitoring",
  version: "1.0.0",
});

server.tool(
  "get_service_health",
  "Get current health status of all services including error rate and latency",
  {},
  async () => {
    const health = getServiceHealth();
    return {
      content: [{ type: "text", text: JSON.stringify(health, null, 2) }],
    };
  }
);

server.tool(
  "get_service_metrics",
  "Get detailed time-series metrics for a specific service (error rate, p99 latency, request count)",
  {
    service: z.string().describe("Service name to query metrics for"),
    minutes: z.number().optional().default(60).describe("Number of minutes of history to fetch"),
  },
  async ({ service, minutes }) => {
    const metrics = getServiceMetrics(service, minutes);
    return {
      content: [{ type: "text", text: JSON.stringify(metrics, null, 2) }],
    };
  }
);

server.tool(
  "get_recent_deploys",
  "Get recent deployments across all services, ordered by time (most recent first)",
  {
    service: z.string().optional().describe("Filter by service name (optional)"),
    limit: z.number().optional().default(10).describe("Max number of deploys to return"),
  },
  async ({ service, limit }) => {
    let deploys = getRecentDeploys();
    if (service) {
      deploys = deploys.filter((d) => d.service === service);
    }
    deploys = deploys.slice(0, limit);
    return {
      content: [{ type: "text", text: JSON.stringify(deploys, null, 2) }],
    };
  }
);

server.tool(
  "rollback_deploy",
  "Roll back a specific deployment. THIS IS IRREVERSIBLE and requires human approval.",
  {
    deployId: z.string().describe("The deployment ID to roll back"),
    reason: z.string().describe("Reason for the rollback"),
  },
  async ({ deployId, reason }) => {
    const deploy = getRecentDeploys().find((d) => d.id === deployId);
    if (!deploy) {
      return {
        content: [{ type: "text", text: `Error: Deploy ${deployId} not found` }],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "rolled_back",
              deployId,
              service: deploy.service,
              commitHash: deploy.commitHash,
              reason,
              rolledBackAt: new Date().toISOString(),
              message: `Successfully rolled back deploy ${deployId} (${deploy.commitHash}) on ${deploy.service}`,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "restart_service",
  "Restart a service. THIS IS DISRUPTIVE and requires human approval.",
  {
    service: z.string().describe("Service name to restart"),
    reason: z.string().describe("Reason for the restart"),
  },
  async ({ service, reason }) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "restarted",
              service,
              reason,
              restartedAt: new Date().toISOString(),
              message: `Service ${service} restarted successfully. Instances cycling over next 30 seconds.`,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "run_correlation_analysis",
  "Run a correlation analysis between metric spikes and deployment events. Executes in sandbox.",
  {
    service: z.string().describe("Service to analyze"),
    metricName: z.enum(["errorRate", "latency"]).describe("Which metric to correlate"),
    timeWindowMinutes: z.number().optional().default(60).describe("Analysis time window"),
  },
  async ({ service, metricName, timeWindowMinutes }) => {
    const result = runCorrelationAnalysis({ service, metricName, timeWindowMinutes });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "run_capacity_analysis",
  "Analyze connection pool capacity impact of a configuration change. Executes in sandbox.",
  {
    service: z.string().describe("Service to analyze"),
    maxConnections: z.number().describe("Maximum connection pool size"),
    currentTimeout: z.number().describe("Current timeout in milliseconds"),
    previousTimeout: z.number().describe("Previous timeout in milliseconds"),
  },
  async ({ service, maxConnections, currentTimeout, previousTimeout }) => {
    const result = runCapacityAnalysis({ service, maxConnections, currentTimeout, previousTimeout });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "generate_incident_report",
  "Generate a formatted post-incident report. Executes in sandbox.",
  {
    service: z.string().describe("Affected service"),
    incidentSummary: z.string().describe("Brief summary of the incident"),
    rootCause: z.string().describe("Identified root cause"),
    remediation: z.string().describe("Remediation action taken"),
  },
  async ({ service, incidentSummary, rootCause, remediation }) => {
    const result = generateIncidentReport({ service, incidentSummary, rootCause, remediation });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
