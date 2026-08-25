# AI Incident Responder Agent

An autonomous AI agent that investigates production incidents, diagnoses root causes, and executes approved remediations — powered by [TrueForge](https://github.com/truefoundry/trueforge).

Built for the [TrueForge Agent Harness Hackathon](https://www.wemakedevs.org/hackathons/trueforge) (Aug 24–30, 2026)

---

## What It Does

When a production alert fires, the agent:

1. Investigates service health, metrics, and deployment history via MCP tools
2. Spawns parallel sub-agents for metrics and logs analysis
3. Runs correlation analysis in a sandbox to match deploy timing with error spikes
4. Diagnoses the root cause with evidence
5. Proposes remediation and waits for human approval
6. Executes the rollback only after explicit approval
7. Verifies recovery by re-checking metrics

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      TrueForge Harness                       │
│         (Agent Loop, Sandbox, Approvals, Sessions)           │
└──────┬──────────────┬───────────────┬───────────────┬───────┘
       │              │               │               │
       ▼              ▼               ▼               ▼
┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
│ Monitoring │ │    Logs    │ │  Sandbox   │ │ MCP Server │
│ (analysis  │ │ (audit &   │ │ (safe      │ │ (tool      │
│  & metrics)│ │  forensics)│ │  scripts)  │ │  integr.)  │
└─────┬──────┘ └─────┬──────┘ └────────────┘ └────────────┘
      │               │
      └───────┬───────┘
              ▼
   ┌─────────────────────┐
   │   Agent Backend     │
   │   (Express + WS)    │
   └──────────┬──────────┘
              │ WebSocket
              ▼
   ┌─────────────────────┐
   │    UI Dashboard     │
   │  (React + Vite)     │
   └─────────────────────┘
```

---

## Project Structure

```
AI-Incident-Responder/
│
├── trueforge/
│   ├── agent.yaml                  TrueForge agent manifest
│   ├── mcp-servers.yaml            MCP server definitions
│   └── model-catalog.yaml          Model provider catalog
│
├── packages/
│   ├── shared/
│   │   └── src/
│   │       ├── types.ts            Shared TypeScript interfaces
│   │       ├── constants.ts        Service names, config values
│   │       └── index.ts            Package exports
│   │
│   ├── monitoring-mcp/
│   │   └── src/
│   │       ├── index.ts            MCP server entry point (8 tools)
│   │       ├── sandbox-tools.ts    Correlation & capacity analysis
│   │       └── data/
│   │           └── metrics.ts      Simulated metrics & deploy data
│   │
│   ├── logs-mcp/
│   │   └── src/
│   │       ├── index.ts            MCP server entry point (3 tools)
│   │       └── data/
│   │           └── logs.ts         Simulated log entries
│   │
│   ├── agent/
│   │   └── src/
│   │       ├── index.ts            Express + WebSocket server
│   │       ├── trueforge-client.ts TrueForge SDK wrapper
│   │       ├── trueforge-bridge.ts Event translator (harness → timeline)
│   │       ├── notifications.ts    Slack webhook notifications
│   │       └── register-agent.ts   Agent manifest validator
│   │
│   └── ui/
│       ├── src/
│       │   ├── App.tsx             Main app with WebSocket state
│       │   ├── types.ts            UI type definitions
│       │   └── components/
│       │       ├── Header.tsx      Nav bar + connection status
│       │       ├── IncidentPanel.tsx Incident details card
│       │       ├── Timeline.tsx    Live investigation timeline
│       │       ├── ApprovalPanel.tsx Approve/deny gate UI
│       │       ├── MetricsChart.tsx SVG sparkline charts
│       │       ├── StatusBar.tsx   Footer status bar
│       │       └── EmptyState.tsx  Landing state
│       ├── index.html
│       ├── vite.config.ts
│       └── tailwind.config.js
│
├── scripts/
│   └── setup-local.ps1            Local dev setup script
│
├── docker-compose.yml              Full stack Docker setup
├── package.json                    Monorepo workspace config
├── tsconfig.base.json              Shared TypeScript config
├── .env.example                    Environment template
├── .gitignore
└── README.md
```

---

## Investigation Timeline (20 steps)

```
Step  Type            Title                                         Tool Used
────  ──────────────  ────────────────────────────────────────────  ──────────────────────────────────
 1    info            Incident Detected                             —
 2    investigation   Querying Service Health                       monitoring.get_service_health
 3    investigation   Service Health Results                        monitoring.get_service_health
 4    info            Spawning Sub-Agents                           —
 5    investigation   [Metrics Agent] Fetching Payment Metrics      monitoring.get_service_metrics
 6    investigation   [Logs Agent] Searching Error Logs             logs.search_logs
 7    investigation   [Metrics Agent] Metrics Analysis              monitoring.get_service_metrics
 8    investigation   [Metrics Agent] Checking Recent Deployments   monitoring.get_recent_deploys
 9    investigation   [Metrics Agent] Deploy Correlation Found      monitoring.get_recent_deploys
10    investigation   [Logs Agent] Log Analysis Complete            logs.search_logs
11    info            Sub-Agents Complete                           —
12    investigation   Running Correlation Analysis (Sandbox)        monitoring.run_correlation_analysis
13    investigation   Sandbox Analysis Result                       monitoring.run_correlation_analysis
14    diagnosis       Root Cause Identified                         —
15    proposal        Remediation Proposed: Rollback Deploy         —
16    approval        Rollback Approved ← HUMAN APPROVAL GATE      —
17    action          Executing Rollback                            monitoring.rollback_deploy
18    action          Rollback Complete                             monitoring.rollback_deploy
19    verification    Verifying Recovery                            monitoring.get_service_metrics
20    verification    Incident Resolved                             monitoring.get_service_metrics
```

---

## Run Locally

### Prerequisites

- Node.js >= 20
- Docker (for TrueForge)
- An OpenRouter API key (free at https://openrouter.ai)

### 1. Clone and Install

```bash
git clone https://github.com/iittjjee2024/AI-Incident-Responder.git
cd AI-Incident-Responder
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

---

## Run Without TrueForge (Simulation Mode)

The project works fully without TrueForge for demo purposes:

```bash
npm install
npm run dev:agent
npm run dev:ui
```

Open http://localhost:3000 and click **Simulate Alert**. The simulation mode runs the same 20-step investigation flow with sub-agents, sandbox analysis, and approval gates.

---

## TrueForge Features Used

| Feature | How It's Used |
|---------|---------------|
| MCP Tools | Monitoring + Logs servers for read-only investigation |
| Tool Approval | `rollback_deploy` and `restart_service` require human approval |
| Sandbox | Correlation and capacity analysis scripts run in isolation |
| Sub-agents | Parallel Metrics Agent + Logs Agent for faster diagnosis |
| Session Persistence | Investigation state survives disconnects |
| Context Compaction | Long investigations stay within context limits |

---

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

---

## Demo Scenario

The mock data simulates a real incident:

1. Payment-gateway shows 4.2% error rate (normal: 0.5%)
2. 18 minutes ago, deploy `4c21f8a` was pushed — "increase checkout timeout from 5s to 10s"
3. The doubled timeout exhausts the connection pool (50 max connections)
4. Error logs show: "Connection timeout to downstream payment processor after 10000ms"
5. Agent correlates the deploy with the spike and recommends rollback
6. Operator approves, agent rolls back, error rate recovers

---

## License

MIT
