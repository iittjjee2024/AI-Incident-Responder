import { AlertTriangle, Clock, Server, Hash } from "lucide-react";
import type { Incident, AgentSession } from "../types";

interface IncidentPanelProps {
  incident: Incident;
  session?: AgentSession;
}

const severityConfig = {
  critical: { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", glow: "glow-red" },
  high: { color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20", glow: "glow-red" },
  medium: { color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20", glow: "glow-yellow" },
  low: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", glow: "glow-blue" },
};

const statusConfig: Record<string, { label: string; color: string; bg: string; pulse: boolean }> = {
  detected: { label: "DETECTED", color: "text-red-400", bg: "bg-red-500/10", pulse: true },
  investigating: { label: "INVESTIGATING", color: "text-blue-400", bg: "bg-blue-500/10", pulse: true },
  diagnosed: { label: "DIAGNOSED", color: "text-purple-400", bg: "bg-purple-500/10", pulse: false },
  awaiting_approval: { label: "AWAITING APPROVAL", color: "text-yellow-400", bg: "bg-yellow-500/10", pulse: true },
  remediating: { label: "REMEDIATING", color: "text-orange-400", bg: "bg-orange-500/10", pulse: true },
  resolved: { label: "RESOLVED", color: "text-green-400", bg: "bg-green-500/10", pulse: false },
  escalated: { label: "ESCALATED", color: "text-gray-400", bg: "bg-gray-500/10", pulse: false },
};

export function IncidentPanel({ incident, session }: IncidentPanelProps) {
  const severity = severityConfig[incident.severity];
  const status = statusConfig[incident.status] || statusConfig.detected;
  const elapsed = getElapsed(incident.detectedAt);

  return (
    <div className={`glass-card p-5 space-y-4 ${severity.glow}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Hash className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-xs text-gray-500 font-mono">{incident.id}</span>
        </div>
        <span className={`status-badge ${severity.bg} ${severity.color} ${severity.border} border`}>
          {incident.severity.toUpperCase()}
        </span>
      </div>

      <h2 className="text-white font-bold text-lg leading-tight">{incident.title}</h2>

      <div className="flex items-center gap-3 flex-wrap">
        <span className={`status-badge ${status.bg} ${status.color}`}>
          {status.pulse && (
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse-slow" />
          )}
          {status.label}
        </span>
        <span className="text-xs text-gray-500 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {elapsed}
        </span>
      </div>

      <div className="flex items-center gap-4 pt-3 border-t border-white/5">
        <div className="flex items-center gap-2">
          <Server className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-sm text-gray-300 font-medium">{incident.service}</span>
        </div>
        {session && (
          <span className="text-xs text-gray-500 font-mono">{session.id}</span>
        )}
      </div>

      {incident.rootCause && (
        <div className="pt-3 border-t border-white/5">
          <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Root Cause</h3>
          <p className="text-sm text-gray-300 leading-relaxed">{incident.rootCause}</p>
        </div>
      )}

      {incident.summary && (
        <div className="pt-3 border-t border-white/5 bg-green-500/5 -mx-5 -mb-5 px-5 pb-5 rounded-b-2xl">
          <h3 className="text-[10px] font-bold text-green-500 uppercase tracking-widest mb-1.5 pt-3">Resolution</h3>
          <p className="text-sm text-gray-300 leading-relaxed">{incident.summary}</p>
        </div>
      )}
    </div>
  );
}

function getElapsed(since: string): string {
  const ms = Date.now() - new Date(since).getTime();
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
