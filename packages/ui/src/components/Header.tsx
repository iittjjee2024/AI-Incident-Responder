import { Activity, Zap } from "lucide-react";

interface HeaderProps {
  connected: boolean;
  onTriggerIncident: () => void;
}

export function Header({ connected, onTriggerIncident }: HeaderProps) {
  return (
    <header className="border-b border-surface-3 bg-surface-1/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent-red/10 flex items-center justify-center">
            <Activity className="w-5 h-5 text-accent-red" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">Incident Responder</h1>
            <p className="text-xs text-gray-400">AI Agent powered by TrueForge</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                connected ? "bg-accent-green animate-pulse-slow" : "bg-gray-500"
              }`}
            />
            <span className="text-xs text-gray-400">
              {connected ? "Connected" : "Disconnected"}
            </span>
          </div>

          <button
            onClick={onTriggerIncident}
            className="flex items-center gap-2 px-4 py-2 bg-accent-red/10 hover:bg-accent-red/20 border border-accent-red/30 text-accent-red rounded-lg text-sm font-medium transition-colors"
          >
            <Zap className="w-4 h-4" />
            Simulate Alert
          </button>
        </div>
      </div>
    </header>
  );
}
