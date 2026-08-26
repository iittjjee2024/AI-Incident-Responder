import { useState } from "react";
import { ShieldAlert, Check, X, AlertTriangle } from "lucide-react";
import type { ApprovalRequest } from "../types";

interface ApprovalPanelProps {
  approvals: ApprovalRequest[];
  onRespond: (requestId: string, approved: boolean, reason?: string) => void;
}

const riskColors = {
  low: { text: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20" },
  medium: { text: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20" },
  high: { text: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20" },
  critical: { text: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
};

export function ApprovalPanel({ approvals, onRespond }: ApprovalPanelProps) {
  const [denyReason, setDenyReason] = useState("");
  const [showDenyInput, setShowDenyInput] = useState<string | null>(null);

  return (
    <div className="glass-card p-5 border-yellow-500/20 glow-yellow animate-fadeIn">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
          <ShieldAlert className="w-4 h-4 text-yellow-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-yellow-400">Human Approval Required</h3>
          <p className="text-[10px] text-yellow-600">Agent is paused waiting for your decision</p>
        </div>
      </div>

      {approvals.map((approval) => {
        const risk = riskColors[approval.risk];
        return (
          <div key={approval.id} className="space-y-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5 shrink-0" />
              <p className="text-white font-semibold text-sm">{approval.description}</p>
            </div>

            <div className="flex items-center gap-3">
              <span className={`status-badge ${risk.bg} ${risk.text} ${risk.border} border`}>
                RISK: {approval.risk.toUpperCase()}
              </span>
              <span className={`text-xs font-medium ${approval.reversible ? "text-green-500" : "text-red-400"}`}>
                {approval.reversible ? "Reversible" : "Irreversible"}
              </span>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed bg-surface-2/50 rounded-lg p-3 border border-white/5">
              {approval.context}
            </p>

            {showDenyInput === approval.id ? (
              <div className="space-y-2 animate-fadeIn">
                <input
                  type="text"
                  placeholder="Reason for denial (optional)"
                  value={denyReason}
                  onChange={(e) => setDenyReason(e.target.value)}
                  className="w-full px-3 py-2.5 bg-surface-2 border border-white/10 rounded-xl text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20 transition-all"
                  autoFocus
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      onRespond(approval.id, false, denyReason || undefined);
                      setShowDenyInput(null);
                      setDenyReason("");
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-xl text-sm font-semibold transition-all"
                  >
                    Confirm Deny
                  </button>
                  <button
                    onClick={() => { setShowDenyInput(null); setDenyReason(""); }}
                    className="px-4 py-2.5 bg-surface-2 hover:bg-surface-3 border border-white/10 text-gray-400 rounded-xl text-sm transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => onRespond(approval.id, true)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-500/10 to-emerald-500/10 hover:from-green-500/20 hover:to-emerald-500/20 border border-green-500/30 hover:border-green-500/50 text-green-400 rounded-xl text-sm font-bold transition-all duration-200"
                >
                  <Check className="w-4 h-4" />
                  Approve Rollback
                </button>
                <button
                  onClick={() => setShowDenyInput(approval.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 hover:border-red-500/40 text-red-400 rounded-xl text-sm font-bold transition-all duration-200"
                >
                  <X className="w-4 h-4" />
                  Deny
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
