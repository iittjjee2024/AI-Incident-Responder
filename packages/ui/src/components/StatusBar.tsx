import { Wifi, WifiOff, Activity } from "lucide-react";
import type { AgentSession } from "../types";

interface StatusBarProps {
  connected: boolean;
  incidentCount: number;
  activeSession?: AgentSession;
}

export function StatusBar({ connected, incidentCount, activeSession }: StatusBarProps) {
  return (
    <footer className="border-t border-surface-3 bg-surface-1/80 backdrop-blur-md px-6 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            {connected ? (
              <Wifi className="w-3 h-3 text-green-400" />
            ) : (
              <WifiOff className="w-3 h-3 text-red-400" />
            )}
            {connected ? "WebSocket connected" : "Reconnecting..."}
          </span>
          <span className="flex items-center gap-1.5">
            <Activity className="w-3 h-3" />
            {incidentCount} incident{incidentCount !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {activeSession && (
            <span>
              Session: <span className="font-mono text-gray-400">{activeSession.id}</span>
              {" | "}
              <span className="text-gray-400">{activeSession.currentStep}</span>
            </span>
          )}
          <span>TrueForge Agent Harness</span>
        </div>
      </div>
    </footer>
  );
}
