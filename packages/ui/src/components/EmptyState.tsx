import { Siren, Zap } from "lucide-react";

interface EmptyStateProps {
  onTriggerIncident: () => void;
}

export function EmptyState({ onTriggerIncident }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-16 h-16 rounded-2xl bg-surface-2 flex items-center justify-center mb-6">
        <Siren className="w-8 h-8 text-gray-500" />
      </div>

      <h2 className="text-xl font-semibold text-white mb-2">No Active Incidents</h2>
      <p className="text-gray-400 max-w-md mb-8">
        The AI Incident Responder is standing by. When an alert fires, the agent will
        automatically investigate, diagnose, and propose remediation with human approval
        gates.
      </p>

      <button
        onClick={onTriggerIncident}
        className="flex items-center gap-2 px-6 py-3 bg-accent-red/10 hover:bg-accent-red/20 border border-accent-red/30 text-accent-red rounded-lg font-medium transition-colors"
      >
        <Zap className="w-5 h-5" />
        Simulate Production Alert
      </button>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl w-full">
        <FeatureCard
          title="Real Tools"
          description="MCP servers for metrics, logs, and deployment actions"
        />
        <FeatureCard
          title="Sandboxed Execution"
          description="Analysis scripts run in isolated environments"
        />
        <FeatureCard
          title="Human Approval"
          description="Destructive actions require explicit approval"
        />
      </div>
    </div>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="glass-card p-4 text-left">
      <h3 className="text-sm font-medium text-gray-200 mb-1">{title}</h3>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
  );
}
