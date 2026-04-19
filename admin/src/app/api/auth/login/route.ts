import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { randomUUID } from "crypto";
import { findAdminByUsername, saveAdmin } from "@/lib/store";
import { verifyPassword, encryptToken, hashPassword } from "@/lib/auth";

async function initializeSuperAdminIfNeeded() {
  const superAdmin = await findAdminByUsername("25429508");

  if (!superAdmin) {
    await saveAdmin({
      id: randomUUID(),
      username: "25429508",
      fullName: "Super Admin",
      role: "admin",
      passwordHash: hashPassword("20Rafael1?"),
      createdAt: new Date().toISOString(),
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    await initializeSuperAdminIfNeeded();

    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username e senha são obrigatórios" },
        { status: 400 }
      );
    }
    if (!/^\d+$/.test(username)) {
      return NextResponse.json(
        { error: "Username deve conter apenas números" },
        { status: 400 }
      );
    }

    const admin = await findAdminByUsername(username);

    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return NextResponse.json(
        { error: "Credenciais inválidas" },
        { status: 401 }
      );
    }

    const token = encryptToken({
      id: admin.id,
      username: admin.username,
      fullName: admin.fullName,
      role: admin.role,
      iat: Date.now(),
    });

    const response = NextResponse.json(
      {
        success: true,
        admin: {
          id: admin.id,
          username: admin.username,
          fullName: admin.fullName,
          role: admin.role,
        },
      },
      { status: 200 }
    );

    response.cookies.set("adminToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Erro ao processar login" },
      { status: 500 }
    );
  }
}
