import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readStore, saveReport } from "@/lib/store";
import { broadcastReportCreated, ensureWSServer } from "@/lib/ws-server";
import type { ReportCategory } from "@/lib/types";

const reportSchema = z.object({
  userId: z.string().min(1),
  category: z.enum([
    "assedio",
    "estupro_marital",
    "violencia_fisica_emocional",
    "sequestro",
  ]),
  plusCode: z.string().min(4),
  latitude: z.number(),
  longitude: z.number(),
  description: z.string().optional(),
});

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function categoryLabel(category: ReportCategory) {
  if (category === "assedio") return "Assédio";
  if (category === "estupro_marital") return "Estupro marital";
  if (category === "violencia_fisica_emocional") return "Violência física e emocional";
  return "Sequestro";
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET() {
  ensureWSServer();
  const store = await readStore();

  const reports = store.reports.slice(0, 100).map((report) => {
    const user = store.users.find((item) => item.id === report.userId);
    return {
      ...report,
      categoryLabel: categoryLabel(report.category),
      user: user
        ? {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
          }
        : null,
    };
  });

  return NextResponse.json({ reports }, { headers: corsHeaders() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = reportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados da denúncia inválidos." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const store = await readStore();
    const user = store.users.find((item) => item.id === parsed.data.userId);

    if (!user) {
      return NextResponse.json(
        { error: "Usuária não encontrada." },
        { status: 404, headers: corsHeaders() }
      );
    }

    const now = new Date().toISOString();
    const report = {
      id: crypto.randomUUID(),
      userId: parsed.data.userId,
      category: parsed.data.category,
      status: "active" as const,
      plusCode: parsed.data.plusCode,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      description: parsed.data.description,
      trackingEnabled: parsed.data.category === "sequestro",
      createdAt: now,
      updatedAt: now,
    };

    await saveReport(report);
    await broadcastReportCreated(report);

    return NextResponse.json(
      {
        ...report,
        categoryLabel: categoryLabel(report.category),
      },
      { status: 201, headers: corsHeaders() }
    );
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao registrar denúncia." },
      { status: 500, headers: corsHeaders() }
    );
  }
}
