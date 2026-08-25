import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { searchLogs, getLogContext, getErrorSummary } from "./data/logs.js";

const server = new McpServer({
  name: "logs",
  version: "1.0.0",
});

server.tool(
  "search_logs",
  "Search application logs by service, level, and keyword. Returns matching log entries.",
  {
    service: z.string().optional().describe("Filter by service name"),
    level: z.enum(["error", "warn", "info", "debug"]).optional().describe("Filter by log level"),
    keyword: z.string().optional().describe("Search keyword in log messages"),
    minutes: z.number().optional().default(60).describe("How far back to search (in minutes)"),
    limit: z.number().optional().default(50).describe("Maximum entries to return"),
  },
  async ({ service, level, keyword, minutes, limit }) => {
    const results = searchLogs({ service, level, keyword, minutes, limit });
    return {
      content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
  }
);

server.tool(
  "get_log_context",
  "Get surrounding log entries for a specific trace ID to understand the full request flow",
  {
    traceId: z.string().describe("Trace ID to look up"),
  },
  async ({ traceId }) => {
    const context = getLogContext(traceId);
    return {
      content: [{ type: "text", text: JSON.stringify(context, null, 2) }],
    };
  }
);

server.tool(
  "get_error_summary",
  "Get a summary of error patterns grouped by service and error type over a time window",
  {
    minutes: z.number().optional().default(30).describe("Time window in minutes"),
  },
  async ({ minutes }) => {
    const summary = getErrorSummary(minutes);
    return {
      content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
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
