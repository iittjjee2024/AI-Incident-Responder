import { useRef, useEffect } from "react";
import {
  Search,
  Brain,
  FileText,
  ShieldCheck,
  Play,
  CheckCircle2,
  Info,
  Cpu,
} from "lucide-react";
import type { TimelineEntry } from "../types";

interface TimelineProps {
  entries: TimelineEntry[];
}

const typeConfig: Record<
  TimelineEntry["type"],
  { icon: typeof Search; color: string; bgColor: string; borderColor: string }
> = {
  investigation: { icon: Search, color: "text-blue-400", bgColor: "bg-blue-500/10", borderColor: "border-blue-500/20" },
  diagnosis: { icon: Brain, color: "text-purple-400", bgColor: "bg-purple-500/10", borderColor: "border-purple-500/20" },
  proposal: { icon: FileText, color: "text-yellow-400", bgColor: "bg-yellow-500/10", borderColor: "border-yellow-500/20" },
  approval: { icon: ShieldCheck, color: "text-green-400", bgColor: "bg-green-500/10", borderColor: "border-green-500/20" },
  action: { icon: Play, color: "text-orange-400", bgColor: "bg-orange-500/10", borderColor: "border-orange-500/20" },
  verification: { icon: CheckCircle2, color: "text-emerald-400", bgColor: "bg-emerald-500/10", borderColor: "border-emerald-500/20" },
  info: { icon: Info, color: "text-gray-400", bgColor: "bg-gray-500/10", borderColor: "border-gray-500/20" },
};

export function Timeline({ entries }: TimelineProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-5">
        <Cpu className="w-4 h-4 text-blue-400" />
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
          Agent Activity
        </h3>
        <span className="ml-auto text-xs text-gray-600 font-mono">{entries.length} steps</span>
      </div>

      <div className="space-y-0.5 max-h-[650px] overflow-y-auto pr-2">
        {entries.map((entry, idx) => {
          const config = typeConfig[entry.type];
          const Icon = config.icon;
          const isLast = idx === entries.length - 1;

          return (
            <div
              key={idx}
              className={`flex gap-3 ${isLast ? "animate-fadeIn" : ""}`}
            >
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-lg ${config.bgColor} border ${config.borderColor} flex items-center justify-center shrink-0 transition-all ${
                    isLast ? "scale-110 shadow-lg" : ""
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${config.color}`} />
                </div>
                {idx < entries.length - 1 && (
                  <div className="w-px flex-1 bg-gradient-to-b from-white/10 to-transparent my-1 min-h-[8px]" />
                )}
              </div>

              <div className="pb-4 flex-1 min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h4 className="text-sm font-semibold text-white truncate">{entry.title}</h4>
                  <time className="text-[10px] text-gray-600 font-mono shrink-0">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </time>
                </div>
                <p className="text-[13px] text-gray-400 mt-0.5 leading-relaxed line-clamp-3">{entry.detail}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {entry.toolUsed && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-3/50 text-[10px] text-gray-500 font-mono border border-white/5">
                      {entry.toolUsed}
                    </span>
                  )}
                  {entry.requiresApproval && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-yellow-500/10 text-[10px] text-yellow-400 font-semibold border border-yellow-500/20">
                      REQUIRES APPROVAL
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
