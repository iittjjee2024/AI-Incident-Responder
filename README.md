# AI Incident Responder Agent

An autonomous AI agent that investigates production incidents, diagnoses root causes, and executes approved remediations — powered by [TrueForge](https://github.com/truefoundry/trueforge).

Built for the [TrueForge Agent Harness Hackathon](https://www.wemakedevs.org/hackathons/trueforge) (Aug 24–30, 2026)

## What It Does

When a production alert fires, the agent:

1. Investigates service health, metrics, and deployment history via MCP tools
2. Spawns parallel sub-agents for metrics and logs analysis
3. Runs correlation analysis in a sandbox to match deploy timing with error spikes
4. Diagnoses the root cause with evidence
5. Proposes remediation and waits for human approval
6. Executes the rollback only after explicit approval
7. Verifies recovery by re-checking metrics

## Architecture

┌──────────────────────────────────────────────┐
│                TrueForge Harness              │
│  (agent loop, sandbox, approvals, sessions)  │
└────────────────────┬─────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
   ┌────▼────┐ ┌────▼────┐ ┌────▼────┐
   │Monitoring│ │  Logs   │ │ Sandbox │
   │MCP Server│ │MCP Server│ │(analysis│
   │          │ │         │ │ scripts)│
   └──────────┘ └─────────┘ └─────────┘
        │            │
        └─────┬──────┘
              │
     ┌────────▼────────┐
     │  Agent Backend   │
     │  (Express + WS)  │
     └────────┬────────┘
              │ WebSocket
     ┌────────▼────────┐
     │   UI Dashboard   │
     │  (React + Vite)  │
     └─────────────────┘

## Run Locally

### Prerequisites

- Node.js >= 20
- Docker (for TrueForge)
- An OpenRouter API key (free at https://openrouter.ai)

### 1. Clone and Install

```bash
git clone https://github.com/YOUR_USERNAME/incident-responder-agent.git
cd incident-responder-agent
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your OpenRouter API key.

### 3. Start TrueForge

```bash
docker run -d --name trueforge -p 4000:8790 -e HOST=0.0.0.0 node:22 bash -c "npx -y @truefoundry/trueforge@latest"
```

Open http://localhost:4000, go to Settings, and add your model provider:
- Type: OpenAI-compatible
- Base URL: `https://openrouter.ai/api/v1`
- API Key: your OpenRouter key
- Model: any free model (e.g. `google/gemma-4-31b-it:free`)

### 4. Start the Agent Backend

```bash
npm run dev:agent
```

### 5. Start the UI

```bash
npm run dev:ui
```

### 6. Run the Demo

Open http://localhost:3000 and click **Simulate Alert**.

Watch the agent investigate, diagnose, and pause for your approval before rolling back.

## Run Without TrueForge (Simulation Mode)

The project works fully without TrueForge for demo purposes:

  bash
npm install
npm run dev:agent
npm run dev:ui

Open http://localhost:3000 and click **Simulate Alert**. The simulation mode runs the same 20-step investigation flow with sub-agents, sandbox analysis, and approval gates.

## Project Structure

├── trueforge/
│   ├── agent.yaml              TrueForge agent manifest
│   ├── mcp-servers.yaml        MCP server definitions
│   └── model-catalog.yaml      Model provider catalog
├── packages/
│   ├── shared/                 Shared TypeScript types
│   ├── monitoring-mcp/         Mock monitoring MCP server
│   ├── logs-mcp/               Mock log aggregation MCP server
│   ├── agent/                  Agent backend (Express + WebSocket)
│   └── ui/                     React dashboard (Vite + Tailwind)
├── docker-compose.yml
└── README.md

## TrueForge Features Used

| Feature | How It's Used |
|---------|---------------|
| MCP Tools | Monitoring + Logs servers for read-only investigation |
| Tool Approval | `rollback_deploy` and `restart_service` require human approval |
| Sandbox | Correlation and capacity analysis scripts run in isolation |
| Sub-agents | Parallel Metrics Agent + Logs Agent for faster diagnosis |
| Session Persistence | Investigation state survives disconnects |
| Context Compaction | Long investigations stay within context limits |

## MCP Tools

### Monitoring MCP

| Tool | Description | Approval Required |
|------|-------------|:-:|
| get_service_health | Health status of all services | No |
| get_service_metrics | Time-series metrics (error rate, latency) | No |
| get_recent_deploys | Deployment history | No |
| run_correlation_analysis | Correlate metric spikes with deploys (sandbox) | No |
| run_capacity_analysis | Model connection pool behavior (sandbox) | No |
| generate_incident_report | Create post-incident report (sandbox) | No |
| rollback_deploy | Roll back a specific deploy | Yes |
| restart_service | Restart a service | Yes |

### Logs MCP

| Tool | Description | Approval Required |
|------|-------------|:-:|
| search_logs | Search logs by service/level/keyword | No |
| get_log_context | Get full trace context | No |
| get_error_summary | Error patterns by service | No |

## Demo Scenario

The mock data simulates a real incident:

1. Payment-gateway shows 4.2% error rate (normal: 0.5%)
2. 18 minutes ago, deploy `4c21f8a` was pushed — "increase checkout timeout from 5s to 10s"
3. The doubled timeout exhausts the connection pool (50 max connections)
4. Error logs show: "Connection timeout to downstream payment processor after 10000ms"
5. Agent correlates the deploy with the spike and recommends rollback
6. Operator approves, agent rolls back, error rate recovers

## Investigation Timeline (20 steps)

[info]          Incident Detected
[investigation] Querying Service Health
[investigation] Service Health Results
[info]          Spawning Sub-Agents
[investigation] [Metrics Agent] Fetching Payment Gateway Metrics
[investigation] [Logs Agent] Searching Error Logs
[investigation] [Metrics Agent] Metrics Analysis
[investigation] [Metrics Agent] Checking Recent Deployments
[investigation] [Metrics Agent] Deploy Correlation Found
[investigation] [Logs Agent] Log Analysis Complete
[info]          Sub-Agents Complete
[investigation] Running Correlation Analysis (Sandbox)
[investigation] Sandbox Analysis Result
[diagnosis]     Root Cause Identified
[proposal]      Remediation Proposed: Rollback Deploy
[approval]      Rollback Approved              <- human approval gate
[action]        Executing Rollback
[action]        Rollback Complete
[verification]  Verifying Recovery
[verification]  Incident Resolved
```

## License

MIT
