import { AlertTriangle, Clock, Server, GitBranch } from "lucide-react";
import type { Incident, AgentSession } from "../types";

interface IncidentPanelProps {
  incident: Incident;
  session?: AgentSession;
}

const severityColors = {
  critical: "bg-red-500/10 text-red-400 border-red-500/30",
  high: "bg-orange-500/10 text-orange-400 border-orange-500/30",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  low: "bg-blue-500/10 text-blue-400 border-blue-500/30",
};

const statusColors: Record<string, string> = {
  detected: "bg-red-500/10 text-red-400",
  investigating: "bg-blue-500/10 text-blue-400",
  diagnosed: "bg-purple-500/10 text-purple-400",
  awaiting_approval: "bg-yellow-500/10 text-yellow-400",
  remediating: "bg-orange-500/10 text-orange-400",
  resolved: "bg-green-500/10 text-green-400",
  escalated: "bg-gray-500/10 text-gray-400",
};

const statusLabels: Record<string, string> = {
  detected: "Detected",
  investigating: "Investigating",
  diagnosed: "Diagnosed",
  awaiting_approval: "Awaiting Approval",
  remediating: "Remediating",
  resolved: "Resolved",
  escalated: "Escalated",
};

export function IncidentPanel({ incident, session }: IncidentPanelProps) {
  const elapsed = getElapsed(incident.detectedAt);

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-accent-orange" />
          <span className="text-xs text-gray-400 font-mono">{incident.id}</span>
        </div>
        <span className={`status-badge ${severityColors[incident.severity]}`}>
          {incident.severity.toUpperCase()}
        </span>
      </div>

      <h2 className="text-white font-semibold text-lg leading-tight">{incident.title}</h2>

      <div className="flex items-center gap-3">
        <span className={`status-badge ${statusColors[incident.status]}`}>
          {incident.status === "investigating" && (
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
          )}
          {statusLabels[incident.status]}
        </span>
        <span className="text-xs text-gray-500 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {elapsed}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-surface-3">
        <div className="flex items-center gap-2">
          <Server className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-sm text-gray-300">{incident.service}</span>
        </div>
        {session && (
          <div className="flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-gray-500" />
            <span className="text-sm text-gray-300 font-mono text-xs">{session.id}</span>
          </div>
        )}
      </div>

      {incident.rootCause && (
        <div className="pt-3 border-t border-surface-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
            Root Cause
          </h3>
          <p className="text-sm text-gray-300 leading-relaxed">{incident.rootCause}</p>
        </div>
      )}

      {incident.summary && (
        <div className="pt-3 border-t border-surface-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
            Resolution Summary
          </h3>
          <p className="text-sm text-gray-300 leading-relaxed">{incident.summary}</p>
        </div>
      )}
    </div>
  );
}

function getElapsed(since: string): string {
  const ms = Date.now() - new Date(since).getTime();
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}
