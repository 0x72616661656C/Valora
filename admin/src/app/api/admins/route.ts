import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { randomUUID } from "crypto";
import { saveAdmin, findAdminByUsername, getAllAdmins } from "@/lib/store";
import { hashPassword } from "@/lib/auth";
import type { AdminRole } from "@/lib/types";

export async function GET(_request: NextRequest) {
  try {
    const admins = await getAllAdmins();
    const adminsList = admins.map((a) => ({
      id: a.id,
      username: a.username,
      fullName: a.fullName,
      role: a.role,
      createdAt: a.createdAt,
      createdBy: a.createdBy,
    }));

    return NextResponse.json({ admins: adminsList }, { status: 200 });
  } catch (error) {
    console.error("Error fetching admins:", error);
    return NextResponse.json(
      { error: "Erro ao buscar admins" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { username, password, fullName, role } = await request.json();

    if (!username || !password || !fullName || !role) {
      return NextResponse.json(
        { error: "Username, senha, nome e role são obrigatórios" },
        { status: 400 }
      );
    }

    if (!["admin", "analyst"].includes(role)) {
      return NextResponse.json(
        { error: "Role deve ser 'admin' ou 'analyst'" },
        { status: 400 }
      );
    }

    // Verify username is numeric
    if (!/^\d+$/.test(username)) {
      return NextResponse.json(
        { error: "Username deve conter apenas números" },
        { status: 400 }
      );
    }

    // Check if username already exists
    const existingAdmin = await findAdminByUsername(username);
    if (existingAdmin) {
      return NextResponse.json(
        { error: "Username já existe" },
        { status: 409 }
      );
    }

    const newAdmin = await saveAdmin({
      id: randomUUID(),
      username,
      fullName,
      role: role as AdminRole,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      createdBy: "public-api",
    });

    return NextResponse.json(
      {
        success: true,
        admin: {
          id: newAdmin.id,
          username: newAdmin.username,
          fullName: newAdmin.fullName,
          role: newAdmin.role,
          createdAt: newAdmin.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating admin:", error);
    return NextResponse.json(
      { error: "Erro ao criar admin" },
      { status: 500 }
    );
  }
}
