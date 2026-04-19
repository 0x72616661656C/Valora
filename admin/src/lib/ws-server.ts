import crypto from "node:crypto";
import { WebSocketServer, type RawData, type WebSocket } from "ws";
import { readStore, saveReport, updateReport } from "@/lib/store";
import type { Report, User } from "@/lib/types";
import type { ClientMessage, ReportWithUser, ServerMessage } from "@/lib/ws-events";

declare global {
  var __sosWss: WebSocketServer | undefined;
}

const WS_PORT = Number(process.env.WS_PORT ?? 3001);

function categoryLabel(category: string) {
  if (category === "assedio") return "Assédio";
  if (category === "estupro_marital") return "Estupro marital";
  if (category === "violencia_fisica_emocional") return "Violência física e emocional";
  return "Sequestro";
}

function toPublicUser(user: User | undefined | null) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
  };
}

function toPublicListUser(user: User) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
  };
}

async function hydrateReport(report: Report): Promise<ReportWithUser> {
  const store = await readStore();
  const user = store.users.find((item) => item.id === report.userId);
  return {
    ...report,
    categoryLabel: categoryLabel(report.category),
    user: toPublicUser(user),
  };
}

function safeSend(ws: WebSocket, message: ServerMessage) {
  if (ws.readyState !== ws.OPEN) return;
  ws.send(JSON.stringify(message));
}

export function broadcast(message: ServerMessage) {
  const wss = globalThis.__sosWss;
  if (!wss) return;

  for (const client of wss.clients) {
    safeSend(client, message);
  }
}

export async function broadcastReportCreated(report: Report) {
  const hydrated = await hydrateReport(report);
  broadcast({
    event: "report_created",
    payload: { report: hydrated },
  });
}

export async function broadcastReportUpdated(report: Report) {
  const hydrated = await hydrateReport(report);
  broadcast({
    event: "report_updated",
    payload: { report: hydrated },
  });
}

export function broadcastUserCreated(user: User) {
  broadcast({
    event: "user_created",
    payload: { user: toPublicListUser(user) },
  });
}

async function handleCreateReport(ws: WebSocket, message: Extract<ClientMessage, { event: "create_report" }>) {
  const store = await readStore();
  const user = store.users.find((item) => item.id === message.payload.userId);

  if (!user) {
    safeSend(ws, {
      event: "ack",
      requestId: message.requestId,
      payload: { ok: false, error: "Usuária não encontrada." },
    });
    return;
  }

  const now = new Date().toISOString();
  const report: Report = {
    id: crypto.randomUUID(),
    userId: message.payload.userId,
    category: message.payload.category,
    status: "active",
    plusCode: message.payload.plusCode,
    latitude: message.payload.latitude,
    longitude: message.payload.longitude,
    description: message.payload.description,
    trackingEnabled: message.payload.category === "sequestro",
    createdAt: now,
    updatedAt: now,
  };

  await saveReport(report);
  const hydrated = await hydrateReport(report);

  safeSend(ws, {
    event: "ack",
    requestId: message.requestId,
    payload: { ok: true, report: hydrated },
  });

  broadcast({
    event: "report_created",
    payload: { report: hydrated },
  });
}

async function handleUpdateLocation(ws: WebSocket, message: Extract<ClientMessage, { event: "update_location" }>) {
  const updated = await updateReport(message.payload.reportId, (report) => ({
    ...report,
    plusCode: message.payload.plusCode,
    latitude: message.payload.latitude,
    longitude: message.payload.longitude,
    trackingEnabled: message.payload.trackingEnabled ?? report.trackingEnabled,
    updatedAt: new Date().toISOString(),
  }));

  if (!updated) {
    safeSend(ws, {
      event: "ack",
      requestId: message.requestId,
      payload: { ok: false, error: "Denúncia não encontrada." },
    });
    return;
  }

  const hydrated = await hydrateReport(updated);

  safeSend(ws, {
    event: "ack",
    requestId: message.requestId,
    payload: { ok: true, report: hydrated },
  });

  broadcast({
    event: "report_updated",
    payload: { report: hydrated },
  });
}

async function onIncomingMessage(ws: WebSocket, rawData: string) {
  try {
    const parsed = JSON.parse(rawData) as ClientMessage;

    if (parsed.event === "create_report") {
      await handleCreateReport(ws, parsed);
      return;
    }

    if (parsed.event === "update_location") {
      await handleUpdateLocation(ws, parsed);
      return;
    }

    safeSend(ws, {
      event: "ack",
      payload: { ok: false, error: "Evento não suportado." },
    });
  } catch {
    safeSend(ws, {
      event: "ack",
      payload: { ok: false, error: "Mensagem websocket inválida." },
    });
  }
}

export function ensureWSServer() {
  if (globalThis.__sosWss) {
    return globalThis.__sosWss;
  }

  const wss = new WebSocketServer({ port: WS_PORT });

  wss.on("connection", (socket: WebSocket) => {
    socket.on("message", (data: RawData) => {
      const raw = typeof data === "string" ? data : data.toString();
      onIncomingMessage(socket, raw).catch(() => {
        safeSend(socket, {
          event: "ack",
          payload: { ok: false, error: "Erro interno no websocket." },
        });
      });
    });
  });

  globalThis.__sosWss = wss;
  return wss;
}
