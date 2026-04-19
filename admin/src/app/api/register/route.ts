import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readStore, saveUser } from "@/lib/store";
import { broadcastUserCreated, ensureWSServer } from "@/lib/ws-server";

const registerSchema = z.object({
  fullName: z.string().min(3),
  email: z.email(),
  phone: z.string().min(8),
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
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados de cadastro inválidos." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const { fullName, email, phone, password } = parsed.data;

    const store = await readStore();
    const existing = store.users.find((user) => user.email === email);

    if (existing) {
      return NextResponse.json(
        { error: "E-mail já cadastrado." },
        { status: 409, headers: corsHeaders() }
      );
    }

    const user = {
      id: crypto.randomUUID(),
      fullName,
      email,
      phone,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    await saveUser(user);
    broadcastUserCreated(user);

    return NextResponse.json(
      {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
      },
      { status: 201, headers: corsHeaders() }
    );
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao cadastrar usuária." },
      { status: 500, headers: corsHeaders() }
    );
  }
}
