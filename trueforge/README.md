# TrueForge Configuration

This directory contains the TrueForge agent and MCP server configuration for the Incident Responder.

## Files

- **agent.yaml** — The agent manifest defining the incident responder's model, instructions, tools, and configuration
- **mcp-servers.yaml** — Custom MCP server definitions for monitoring and logs

## Setup

1. Start TrueForge locally:
   ```bash
   npx @truefoundry/trueforge
   ```

2. In the TrueForge UI:
   - Add your LLM API key (OpenAI, Anthropic, etc.)
   - Register the two MCP servers from `mcp-servers.yaml`
   - Create an agent using the settings from `agent.yaml`

3. The key configuration points:
   - `rollback_deploy` and `restart_service` tools require human approval (marked as `@destructive`)
   - Sandbox is enabled for running analysis scripts
   - Sub-agents are enabled for parallel investigation
   - Context compaction handles long investigation sessions

## Tool Approval Matrix

| Tool | Read-Only | Requires Approval |
|------|-----------|-------------------|
| get_service_health | Yes | No |
| get_service_metrics | Yes | No |
| get_recent_deploys | Yes | No |
| search_logs | Yes | No |
| get_log_context | Yes | No |
| get_error_summary | Yes | No |
| rollback_deploy | No | **Yes** |
| restart_service | No | **Yes** |
