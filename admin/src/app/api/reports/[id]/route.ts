import { NextResponse } from "next/server";
import { readStore } from "@/lib/store";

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

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = await readStore();

  const report = store.reports.find((item) => item.id === id);
  if (!report) {
    return NextResponse.json(
      { error: "Denúncia não encontrada." },
      { status: 404, headers: corsHeaders() }
    );
  }

  const user = store.users.find((item) => item.id === report.userId);

  return NextResponse.json(
    {
      report,
      user: user
        ? {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
          }
        : null,
    },
    { headers: corsHeaders() }
  );
}
