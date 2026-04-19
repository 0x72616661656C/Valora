import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readStore } from "@/lib/store";
import { ensureWSServer } from "@/lib/ws-server";

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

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

export async function POST(request: Request) {
  try {
    ensureWSServer();
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const { email, password } = parsed.data;
    const store = await readStore();
    const user = store.users.find((item) => item.email === email);

    if (!user || user.passwordHash !== hashPassword(password)) {
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401, headers: corsHeaders() }
      );
    }

    return NextResponse.json(
      {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
      },
      { headers: corsHeaders() }
    );
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao fazer login." },
      { status: 500, headers: corsHeaders() }
    );
  }
}
