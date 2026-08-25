import { useRef, useEffect } from "react";
import {
  Search,
  Brain,
  FileText,
  ShieldCheck,
  Play,
  CheckCircle2,
  Info,
} from "lucide-react";
import type { TimelineEntry } from "../types";

interface TimelineProps {
  entries: TimelineEntry[];
}

const typeConfig: Record<
  TimelineEntry["type"],
  { icon: typeof Search; color: string; bgColor: string }
> = {
  investigation: { icon: Search, color: "text-blue-400", bgColor: "bg-blue-500/10" },
  diagnosis: { icon: Brain, color: "text-purple-400", bgColor: "bg-purple-500/10" },
  proposal: { icon: FileText, color: "text-yellow-400", bgColor: "bg-yellow-500/10" },
  approval: { icon: ShieldCheck, color: "text-green-400", bgColor: "bg-green-500/10" },
  action: { icon: Play, color: "text-orange-400", bgColor: "bg-orange-500/10" },
  verification: { icon: CheckCircle2, color: "text-emerald-400", bgColor: "bg-emerald-500/10" },
  info: { icon: Info, color: "text-gray-400", bgColor: "bg-gray-500/10" },
};

export function Timeline({ entries }: TimelineProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
        Investigation Timeline
      </h3>

      <div className="space-y-1 max-h-[600px] overflow-y-auto pr-2">
        {entries.map((entry, idx) => {
          const config = typeConfig[entry.type];
          const Icon = config.icon;
          const isLast = idx === entries.length - 1;

          return (
            <div key={idx} className="flex gap-3 group">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full ${config.bgColor} flex items-center justify-center shrink-0 ${
                    isLast ? "ring-2 ring-offset-2 ring-offset-surface-1 ring-current " + config.color : ""
                  }`}
                >
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                {idx < entries.length - 1 && (
                  <div className="w-px flex-1 bg-surface-3 my-1" />
                )}
              </div>

              <div className={`pb-4 flex-1 ${isLast ? "animate-fadeIn" : ""}`}>
                <div className="flex items-baseline gap-2">
                  <h4 className="text-sm font-medium text-white">{entry.title}</h4>
                  <time className="text-xs text-gray-500">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </time>
                </div>
                <p className="text-sm text-gray-400 mt-1 leading-relaxed">{entry.detail}</p>
                {entry.toolUsed && (
                  <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded bg-surface-3 text-xs text-gray-500 font-mono">
                    {entry.toolUsed}
                  </span>
                )}
                {entry.requiresApproval && (
                  <span className="inline-flex items-center gap-1 mt-2 ml-2 px-2 py-0.5 rounded bg-yellow-500/10 text-xs text-yellow-400 font-medium">
                    Requires Approval
                  </span>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
