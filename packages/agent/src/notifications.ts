import type { Incident } from "@incident-responder/shared";

const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

interface SlackBlock {
  type: string;
  text?: { type: string; text: string; emoji?: boolean };
  fields?: { type: string; text: string }[];
  elements?: { type: string; text: string }[];
}

export async function notifyIncidentResolved(incident: Incident): Promise<void> {
  if (!SLACK_WEBHOOK_URL) {
    console.log("[Notifications] Slack not configured, skipping notification");
    return;
  }

  const duration = getIncidentDuration(incident.detectedAt);

  const blocks: SlackBlock[] = [
    {
      type: "header",
      text: { type: "plain_text", text: "Incident Resolved", emoji: true },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Incident:*\n${incident.title}` },
        { type: "mrkdwn", text: `*Service:*\n${incident.service}` },
        { type: "mrkdwn", text: `*Severity:*\n${incident.severity.toUpperCase()}` },
        { type: "mrkdwn", text: `*Duration:*\n${duration}` },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Root Cause:*\n${incident.rootCause || "Not determined"}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Resolution:*\n${incident.summary || incident.proposedRemediation || "Resolved by AI agent"}`,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `Resolved by AI Incident Responder | ${new Date().toISOString()}`,
        },
      ],
    },
  ];

  await sendSlackMessage({ blocks });
}

export async function notifyIncidentEscalated(incident: Incident, reason?: string): Promise<void> {
  if (!SLACK_WEBHOOK_URL) {
    console.log("[Notifications] Slack not configured, skipping notification");
    return;
  }

  const blocks: SlackBlock[] = [
    {
      type: "header",
      text: { type: "plain_text", text: "Incident Escalated — Human Action Required", emoji: true },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Incident:*\n${incident.title}` },
        { type: "mrkdwn", text: `*Service:*\n${incident.service}` },
        { type: "mrkdwn", text: `*Severity:*\n${incident.severity.toUpperCase()}` },
        { type: "mrkdwn", text: `*Status:*\nEscalated` },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Proposed Action (Denied):*\n${incident.proposedRemediation || "Unknown"}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Denial Reason:*\n${reason || "No reason provided"}`,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `AI Incident Responder — requires manual intervention | ${new Date().toISOString()}`,
        },
      ],
    },
  ];

  await sendSlackMessage({ blocks });
}

export async function notifyIncidentDetected(incident: Incident): Promise<void> {
  if (!SLACK_WEBHOOK_URL) return;

  const blocks: SlackBlock[] = [
    {
      type: "header",
      text: { type: "plain_text", text: "New Incident Detected", emoji: true },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Alert:*\n${incident.title}` },
        { type: "mrkdwn", text: `*Service:*\n${incident.service}` },
        { type: "mrkdwn", text: `*Severity:*\n${incident.severity.toUpperCase()}` },
        { type: "mrkdwn", text: `*Status:*\nAI Agent Investigating` },
      ],
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `AI Incident Responder is investigating automatically | ${incident.detectedAt}`,
        },
      ],
    },
  ];

  await sendSlackMessage({ blocks });
}

async function sendSlackMessage(payload: { blocks: SlackBlock[] }): Promise<void> {
  if (!SLACK_WEBHOOK_URL) return;

  try {
    const response = await fetch(SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(`[Notifications] Slack webhook failed: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error("[Notifications] Failed to send Slack notification:", error);
  }
}

function getIncidentDuration(detectedAt: string): string {
  const ms = Date.now() - new Date(detectedAt).getTime();
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
