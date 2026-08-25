import { readFileSync } from "fs";
import { resolve } from "path";
import { parse } from "yaml";
import { config } from "dotenv";

config();

async function registerAgent() {
  const manifestPath = resolve(import.meta.dirname, "../../../trueforge/agent.yaml");
  const manifestYaml = readFileSync(manifestPath, "utf-8");
  const manifest = parse(manifestYaml);

  console.log("Agent manifest loaded:");
  console.log(`  Name: ${manifest.name}`);
  console.log(`  Model: ${manifest.model.name}`);
  console.log(`  MCP Servers: ${manifest.mcp_servers.map((s: { name: string }) => s.name).join(", ")}`);
  console.log(`  Sandbox: ${manifest.config.sandbox.enabled ? "enabled" : "disabled"}`);
  console.log(`  Sub-agents: ${manifest.config.dynamic_sub_agents.enabled ? "enabled" : "disabled"}`);
  console.log();

  console.log("Manifest is valid. To register with TrueForge:");
  console.log("  1. Run: npx @truefoundry/trueforge");
  console.log("  2. Open the TrueForge UI");
  console.log("  3. Create a new agent using the settings from trueforge/agent.yaml");
  console.log("  4. Connect the monitoring and logs MCP servers");
  console.log();
  console.log("Or use the TrueForge SDK programmatically once your instance is running.");
}

registerAgent().catch((err) => {
  console.error("Failed to register agent:", err);
  process.exit(1);
});
