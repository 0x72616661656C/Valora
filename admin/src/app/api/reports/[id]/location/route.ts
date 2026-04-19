import { NextResponse } from "next/server";
import { z } from "zod";
import { updateReport } from "@/lib/store";
import { broadcastReportUpdated } from "@/lib/ws-server";

const updateLocationSchema = z.object({
  plusCode: z.string().min(4),
  latitude: z.number(),
  longitude: z.number(),
  trackingEnabled: z.boolean().optional(),
});

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const parsed = updateLocationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados de localização inválidos." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const updated = await updateReport(id, (report) => ({
      ...report,
      plusCode: parsed.data.plusCode,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      trackingEnabled: parsed.data.trackingEnabled ?? report.trackingEnabled,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      return NextResponse.json(
        { error: "Denúncia não encontrada." },
        { status: 404, headers: corsHeaders() }
      );
    }

    await broadcastReportUpdated(updated);

    return NextResponse.json({ report: updated }, { headers: corsHeaders() });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao atualizar localização." },
      { status: 500, headers: corsHeaders() }
    );
  }
}
