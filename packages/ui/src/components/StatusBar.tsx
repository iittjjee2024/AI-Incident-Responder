import { Wifi, WifiOff, Activity, Cpu } from "lucide-react";
import type { AgentSession } from "../types";

interface StatusBarProps {
  connected: boolean;
  incidentCount: number;
  activeSession?: AgentSession;
}

export function StatusBar({ connected, incidentCount, activeSession }: StatusBarProps) {
  return (
    <footer className="border-t border-white/5 bg-surface-0/90 backdrop-blur-xl px-6 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between text-[11px] text-gray-600">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            {connected ? (
              <Wifi className="w-3 h-3 text-green-500" />
            ) : (
              <WifiOff className="w-3 h-3 text-red-500" />
            )}
            {connected ? "Connected" : "Reconnecting..."}
          </span>
          <span className="flex items-center gap-1.5">
            <Activity className="w-3 h-3" />
            {incidentCount} incident{incidentCount !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {activeSession && (
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3 h-3 text-blue-400" />
              <span className="font-mono text-gray-500">{activeSession.currentStep}</span>
            </span>
          )}
          <span className="text-gray-700">Powered by TrueForge</span>
        </div>
      </div>
    </footer>
  );
}
