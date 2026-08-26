import { Shield, Zap, Cpu, Lock, GitBranch } from "lucide-react";

interface EmptyStateProps {
  onTriggerIncident: () => void;
}

export function EmptyState({ onTriggerIncident }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
      <div className="relative mb-8">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500/10 to-orange-500/10 border border-red-500/20 flex items-center justify-center">
          <Shield className="w-10 h-10 text-red-400/80" />
        </div>
        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse-slow" />
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mb-2">Standing By</h2>
      <p className="text-gray-400 max-w-lg mb-10 leading-relaxed">
        The AI Incident Responder is ready. When an alert fires, the agent autonomously
        investigates, diagnoses, and proposes remediation — pausing for your approval
        before any irreversible action.
      </p>

      <button
        onClick={onTriggerIncident}
        className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-red-500/10 to-orange-500/10 hover:from-red-500/20 hover:to-orange-500/20 border border-red-500/20 hover:border-red-500/40 text-red-400 rounded-2xl font-bold text-base transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
      >
        <Zap className="w-5 h-5 group-hover:scale-110 transition-transform" />
        Simulate Production Alert
      </button>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl w-full">
        <FeatureCard
          icon={Cpu}
          title="MCP Tool Integration"
          description="Monitoring and log servers connected via Model Context Protocol"
          color="blue"
        />
        <FeatureCard
          icon={Lock}
          title="Human Approval Gate"
          description="Destructive actions pause and wait for explicit operator approval"
          color="yellow"
        />
        <FeatureCard
          icon={GitBranch}
          title="Parallel Sub-Agents"
          description="Metrics and logs investigated simultaneously for faster diagnosis"
          color="purple"
        />
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description, color }: {
  icon: typeof Cpu;
  title: string;
  description: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    blue: "from-blue-500/10 to-cyan-500/10 border-blue-500/10 text-blue-400",
    yellow: "from-yellow-500/10 to-orange-500/10 border-yellow-500/10 text-yellow-400",
    purple: "from-purple-500/10 to-pink-500/10 border-purple-500/10 text-purple-400",
  };

  return (
    <div className={`rounded-2xl p-5 bg-gradient-to-br ${colors[color]} border text-left`}>
      <Icon className={`w-5 h-5 mb-3 ${colors[color].split(" ").pop()}`} />
      <h3 className="text-sm font-bold text-gray-200 mb-1">{title}</h3>
      <p className="text-xs text-gray-500 leading-relaxed">{description}</p>
    </div>
  );
}
