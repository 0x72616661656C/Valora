import { NextResponse } from "next/server";
import { z } from "zod";
import { updateReport } from "@/lib/store";
import { broadcastReportUpdated, ensureWSServer } from "@/lib/ws-server";

const updateStatusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureWSServer();
    const { id } = await context.params;
    const body = await request.json();

    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Status inválido." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const updated = await updateReport(id, (report) => ({
      ...report,
      status: parsed.data.status,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      return NextResponse.json(
        { error: "Caso não encontrado." },
        { status: 404, headers: corsHeaders() }
      );
    }

    await broadcastReportUpdated(updated);

    return NextResponse.json({ report: updated }, { headers: corsHeaders() });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao atualizar status do caso." },
      { status: 500, headers: corsHeaders() }
    );
  }
}
