import { TrueFoundryGateway, TruefoundryGatewayApi } from "truefoundry-gateway-sdk";

type TurnStreamingEvent = TruefoundryGatewayApi.TurnStreamingEvent;
type ToolApprovalRequiredEvent = TruefoundryGatewayApi.ToolApprovalRequiredEvent;
type ModelMessageEvent = TruefoundryGatewayApi.ModelMessageEvent;
type ModelMessageDeltaEvent = TruefoundryGatewayApi.ModelMessageDeltaEvent;
type TurnDoneEvent = TruefoundryGatewayApi.TurnDoneEvent;

export interface TrueForgeConfig {
  gatewayUrl: string;
  apiKey: string;
  agentName: string;
}

export interface TurnEventHandler {
  onTurnCreated: (turnId: string) => void;
  onModelMessage: (text: string, threadId: string) => void;
  onModelDelta: (delta: string, threadId: string) => void;
  onToolCall: (toolName: string, args: string, threadId: string) => void;
  onToolApprovalRequired: (event: ToolApprovalRequiredEvent) => void;
  onTurnDone: (state: string) => void;
  onThreadCreated: (threadId: string, parentThreadId: string | null) => void;
  onError: (error: Error) => void;
}

export class TrueForgeClient {
  private client: TrueFoundryGateway;
  private agentName: string;
  private activeSessions: Map<string, string> = new Map();

  constructor(config: TrueForgeConfig) {
    this.client = new TrueFoundryGateway({
      baseUrl: config.gatewayUrl,
      apiKey: config.apiKey,
    });
    this.agentName = config.agentName;
  }

  async createSession(incidentId: string): Promise<string> {
    const response = await this.client.agents.sessions.create({
      agentName: this.agentName,
    });

    const sessionId = response.data.id;
    this.activeSessions.set(incidentId, sessionId);
    return sessionId;
  }

  async startInvestigation(
    incidentId: string,
    alertMessage: string,
    handler: TurnEventHandler
  ): Promise<void> {
    const sessionId = this.activeSessions.get(incidentId);
    if (!sessionId) {
      throw new Error(`No session found for incident ${incidentId}`);
    }

    const stream = await this.client.agents.sessions.createTurn(sessionId, {
      input: [
        {
          type: "user.message",
          content: alertMessage,
        },
      ],
    });

    await this.consumeStream(stream, handler);
  }

  async respondToApproval(
    incidentId: string,
    toolCallId: string,
    threadId: string,
    approved: boolean,
    reason?: string,
    handler?: TurnEventHandler
  ): Promise<void> {
    const sessionId = this.activeSessions.get(incidentId);
    if (!sessionId) {
      throw new Error(`No session found for incident ${incidentId}`);
    }

    const approval = approved
      ? { status: "allow" as const }
      : { status: "deny" as const, reason };

    const stream = await this.client.agents.sessions.createTurn(sessionId, {
      input: [
        {
          type: "user.tool_approval",
          threadId,
          toolCallId,
          approval,
        },
      ],
    });

    if (handler) {
      await this.consumeStream(stream, handler);
    }
  }

  async sendMessage(
    incidentId: string,
    message: string,
    handler: TurnEventHandler
  ): Promise<void> {
    const sessionId = this.activeSessions.get(incidentId);
    if (!sessionId) {
      throw new Error(`No session found for incident ${incidentId}`);
    }

    const stream = await this.client.agents.sessions.createTurn(sessionId, {
      input: [
        {
          type: "user.message",
          content: message,
        },
      ],
    });

    await this.consumeStream(stream, handler);
  }

  async cancelInvestigation(incidentId: string): Promise<void> {
    const sessionId = this.activeSessions.get(incidentId);
    if (!sessionId) return;

    await this.client.agents.sessions.cancel(sessionId, {});
  }

  async resumeSession(
    incidentId: string,
    handler: TurnEventHandler
  ): Promise<void> {
    const sessionId = this.activeSessions.get(incidentId);
    if (!sessionId) {
      throw new Error(`No session found for incident ${incidentId}`);
    }

    const turnsPage = await this.client.agents.sessions.listTurns(sessionId, { limit: 1 });
    const turns: Array<{ id: string; state: { status: string } }> = [];
    for await (const turn of turnsPage) {
      turns.push(turn as any);
      break;
    }

    if (turns.length === 0) return;

    const lastTurn = turns[0];
    if (lastTurn.state.status === "running") {
      const stream = await this.client.agents.sessions.subscribeToTurn(
        sessionId,
        lastTurn.id,
        {}
      );
      await this.consumeStream(stream, handler);
    }
  }

  getSessionId(incidentId: string): string | undefined {
    return this.activeSessions.get(incidentId);
  }

  private async consumeStream(
    stream: AsyncIterable<TurnStreamingEvent>,
    handler: TurnEventHandler
  ): Promise<void> {
    try {
      for await (const event of stream) {
        this.dispatchEvent(event, handler);
      }
    } catch (error) {
      handler.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private dispatchEvent(event: TurnStreamingEvent, handler: TurnEventHandler): void {
    switch (event.type) {
      case "turn.created":
        handler.onTurnCreated(event.turnId);
        break;

      case "model.message": {
        const msg = event as ModelMessageEvent;
        if (msg.content) {
          const text = typeof msg.content === "string" ? msg.content : "";
          if (text) handler.onModelMessage(text, msg.threadId);
        }
        if (msg.toolCalls) {
          for (const tc of msg.toolCalls) {
            const toolName = tc.toolInfo?.type === "mcp"
              ? `${(tc.toolInfo as any).serverName}.${tc.function.name}`
              : tc.function.name;
            handler.onToolCall(toolName, tc.function.arguments || "{}", msg.threadId);
          }
        }
        break;
      }

      case "model.message.delta": {
        const delta = event as ModelMessageDeltaEvent;
        if (delta.content) {
          handler.onModelDelta(delta.content, delta.threadId);
        }
        break;
      }

      case "tool.approval_required": {
        handler.onToolApprovalRequired(event as ToolApprovalRequiredEvent);
        break;
      }

      case "thread.created": {
        const threadEvent = event as any;
        handler.onThreadCreated(threadEvent.threadId, threadEvent.parentThreadId || null);
        break;
      }

      case "turn.done": {
        const done = event as TurnDoneEvent;
        handler.onTurnDone(done.state.status);
        break;
      }

      default:
        break;
    }
  }
}

export function createTrueForgeClient(): TrueForgeClient | null {
  const gatewayUrl = process.env.TRUEFORGE_URL || process.env.TFY_GATEWAY_URL;
  const apiKey = process.env.TRUEFORGE_API_KEY || process.env.TFY_API_KEY;
  const agentName = process.env.TRUEFORGE_AGENT_NAME || "incident-responder";

  if (!gatewayUrl || !apiKey) {
    console.log(
      "TrueForge not configured (missing TRUEFORGE_URL or TRUEFORGE_API_KEY). Running in simulation mode."
    );
    return null;
  }

  return new TrueForgeClient({ gatewayUrl, apiKey, agentName });
}
