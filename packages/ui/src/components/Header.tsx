import { Shield, Zap, Radio } from "lucide-react";

interface HeaderProps {
  connected: boolean;
  onTriggerIncident: () => void;
}

export function Header({ connected, onTriggerIncident }: HeaderProps) {
  return (
    <header className="border-b border-white/5 bg-surface-0/90 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/20 to-orange-500/20 flex items-center justify-center border border-red-500/20">
              <Shield className="w-5 h-5 text-red-400" />
            </div>
            {connected && (
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 animate-pulseGlow" />
            )}
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">Incident Responder</h1>
            <p className="text-[11px] text-gray-500 font-medium tracking-wide uppercase">TrueForge Agent</p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-2/50 border border-white/5">
            <Radio className={`w-3 h-3 ${connected ? "text-green-400" : "text-gray-600"}`} />
            <span className="text-[11px] font-medium text-gray-400">
              {connected ? "Live" : "Offline"}
            </span>
          </div>

          <button
            onClick={onTriggerIncident}
            className="group flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-red-500/10 to-orange-500/10 hover:from-red-500/20 hover:to-orange-500/20 border border-red-500/20 hover:border-red-500/40 text-red-400 rounded-xl text-sm font-semibold transition-all duration-200"
          >
            <Zap className="w-4 h-4 group-hover:scale-110 transition-transform" />
            Trigger Alert
          </button>
        </div>
      </div>
    </header>
  );
}
