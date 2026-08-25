import { useState } from "react";
import { ShieldAlert, Check, X } from "lucide-react";
import type { ApprovalRequest } from "../types";

interface ApprovalPanelProps {
  approvals: ApprovalRequest[];
  onRespond: (requestId: string, approved: boolean, reason?: string) => void;
}

const riskColors = {
  low: "text-green-400 bg-green-500/10",
  medium: "text-yellow-400 bg-yellow-500/10",
  high: "text-orange-400 bg-orange-500/10",
  critical: "text-red-400 bg-red-500/10",
};

export function ApprovalPanel({ approvals, onRespond }: ApprovalPanelProps) {
  const [denyReason, setDenyReason] = useState("");
  const [showDenyInput, setShowDenyInput] = useState<string | null>(null);

  return (
    <div className="glass-card p-5 border-yellow-500/30 bg-yellow-500/5">
      <div className="flex items-center gap-2 mb-4">
        <ShieldAlert className="w-5 h-5 text-yellow-400" />
        <h3 className="text-sm font-semibold text-yellow-400 uppercase tracking-wider">
          Approval Required
        </h3>
      </div>

      {approvals.map((approval) => (
        <div key={approval.id} className="space-y-3">
          <p className="text-white font-medium">{approval.description}</p>

          <div className="flex items-center gap-3">
            <span className={`status-badge ${riskColors[approval.risk]}`}>
              Risk: {approval.risk.toUpperCase()}
            </span>
            <span className="text-xs text-gray-400">
              {approval.reversible ? "Reversible" : "Irreversible"}
            </span>
          </div>

          <p className="text-sm text-gray-400 leading-relaxed">{approval.context}</p>

          {showDenyInput === approval.id ? (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Reason for denial (optional)"
                value={denyReason}
                onChange={(e) => setDenyReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 border border-surface-3 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-yellow-500/50"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onRespond(approval.id, false, denyReason || undefined);
                    setShowDenyInput(null);
                    setDenyReason("");
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg text-sm font-medium transition-colors"
                >
                  Confirm Deny
                </button>
                <button
                  onClick={() => {
                    setShowDenyInput(null);
                    setDenyReason("");
                  }}
                  className="px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-surface-3 text-gray-400 rounded-lg text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => onRespond(approval.id, true)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg text-sm font-medium transition-colors"
              >
                <Check className="w-4 h-4" />
                Approve Rollback
              </button>
              <button
                onClick={() => setShowDenyInput(approval.id)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg text-sm font-medium transition-colors"
              >
                <X className="w-4 h-4" />
                Deny
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
