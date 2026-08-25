import { useState, useEffect, useCallback } from "react";
import { Header } from "./components/Header";
import { IncidentPanel } from "./components/IncidentPanel";
import { Timeline } from "./components/Timeline";
import { ApprovalPanel } from "./components/ApprovalPanel";
import { MetricsChart } from "./components/MetricsChart";
import { StatusBar } from "./components/StatusBar";
import { EmptyState } from "./components/EmptyState";
import type { Incident, ApprovalRequest, AgentSession, TimelineEntry } from "./types";

export function App() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<ApprovalRequest[]>([]);
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [connected, setConnected] = useState(false);

  const handleWSMessage = useCallback((event: MessageEvent) => {
    const msg = JSON.parse(event.data);

    switch (msg.type) {
      case "initial_state":
        setIncidents(msg.data.incidents);
        setPendingApprovals(msg.data.pendingApprovals);
        setSessions(msg.data.sessions);
        if (msg.data.incidents.length > 0) {
          setActiveIncident(msg.data.incidents[msg.data.incidents.length - 1]);
        }
        break;

      case "incident_update":
        setIncidents((prev) => {
          const idx = prev.findIndex((i) => i.id === msg.data.id);
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = msg.data;
            return updated;
          }
          return [...prev, msg.data];
        });
        setActiveIncident(msg.data);
        break;

      case "timeline_entry":
        setIncidents((prev) =>
          prev.map((i) =>
            i.id === msg.data.incidentId
              ? { ...i, timeline: [...i.timeline, msg.data.entry] }
              : i
          )
        );
        setActiveIncident((prev) =>
          prev && prev.id === msg.data.incidentId
            ? { ...prev, timeline: [...prev.timeline, msg.data.entry] }
            : prev
        );
        break;

      case "approval_request":
        setPendingApprovals((prev) => [...prev, msg.data.request]);
        break;

      case "approval_response":
        setPendingApprovals((prev) =>
          prev.filter((a) => a.id !== msg.data.response.requestId)
        );
        break;

      case "session_update":
        setSessions((prev) => {
          const idx = prev.findIndex((s) => s.id === msg.data.id);
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = msg.data;
            return updated;
          }
          return [...prev, msg.data];
        });
        break;
    }
  }, []);

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimeout: ReturnType<typeof setTimeout>;

    function connect() {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        reconnectTimeout = setTimeout(connect, 3000);
      };
      ws.onmessage = handleWSMessage;
    }

    connect();
    return () => {
      ws?.close();
      clearTimeout(reconnectTimeout);
    };
  }, [handleWSMessage]);

  async function triggerIncident() {
    await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Payment Gateway Error Rate Spike",
        severity: "high",
        service: "payment-gateway",
        description: "Error rate exceeded threshold (4.2% > 1.0%)",
      }),
    });
  }

  async function handleApproval(requestId: string, approved: boolean, reason?: string) {
    await fetch(`/api/approvals/${requestId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved, respondedBy: "operator", reason }),
    });
  }

  const activeSession = sessions.find((s) => s.incidentId === activeIncident?.id);

  return (
    <div className="min-h-screen flex flex-col">
      <Header connected={connected} onTriggerIncident={triggerIncident} />

      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {!activeIncident ? (
          <EmptyState onTriggerIncident={triggerIncident} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <IncidentPanel incident={activeIncident} session={activeSession} />
              {pendingApprovals.length > 0 && (
                <ApprovalPanel
                  approvals={pendingApprovals}
                  onRespond={handleApproval}
                />
              )}
              <MetricsChart
                service={activeIncident.service}
                visible={activeIncident.status !== "detected"}
              />
            </div>

            <div className="lg:col-span-2">
              <Timeline entries={activeIncident.timeline} />
            </div>
          </div>
        )}
      </main>

      <StatusBar
        connected={connected}
        incidentCount={incidents.length}
        activeSession={activeSession}
      />
    </div>
  );
}
