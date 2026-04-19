import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readStore, updateUser, deleteUser, deleteAdmin } from "@/lib/store";
import { ensureWSServer } from "@/lib/ws-server";
import { getAuthContext, requireAdminRole } from "@/lib/server-auth";

const updateUserSchema = z.object({
  fullName: z.string().min(3),
  email: z.email(),
  phone: z.string().min(8),
  password: z.string().min(6).optional(),
});

function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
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

    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para atualização de perfil." },
        { status: 400, headers: corsHeaders() }
      );
    }

    const store = await readStore();
    const duplicateEmail = store.users.find(
      (user) => user.email === parsed.data.email && user.id !== id
    );

    if (duplicateEmail) {
      return NextResponse.json(
        { error: "E-mail já está em uso." },
        { status: 409, headers: corsHeaders() }
      );
    }

    const updated = await updateUser(id, (user) => ({
      ...user,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash: parsed.data.password
        ? hashPassword(parsed.data.password)
        : user.passwordHash,
    }));

    if (!updated) {
      return NextResponse.json(
        { error: "Usuária não encontrada." },
        { status: 404, headers: corsHeaders() }
      );
    }

    return NextResponse.json(
      {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
      },
      { headers: corsHeaders() }
    );
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao atualizar perfil." },
      { status: 500, headers: corsHeaders() }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext();
    requireAdminRole(auth);

    const { id } = await context.params;

    const store = await readStore();
    const user = store.users.find((u) => u.id === id);
    const admin = store.admins.find((a) => a.id === id);

    if (!user && !admin) {
      return NextResponse.json(
        { error: "Usuária ou Admin não encontrado." },
        { status: 404, headers: corsHeaders() }
      );
    }

    if (admin && admin.role === "admin") {
      return NextResponse.json(
        { error: "Admins não podem deletar outros admins." },
        { status: 403, headers: corsHeaders() }
      );
    }

    if (user) {
      await deleteUser(id);
    } else if (admin && admin.role === "analyst") {
      await deleteAdmin(id);
    }

    return NextResponse.json(
      { message: "Deletado com sucesso." },
      { headers: corsHeaders() }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHORIZED") {
        return NextResponse.json(
          { error: "Não autenticado." },
          { status: 401, headers: corsHeaders() }
        );
      }
      if (error.message === "FORBIDDEN") {
        return NextResponse.json(
          { error: "Sem permissão para deletar usuários." },
          { status: 403, headers: corsHeaders() }
        );
      }
    }
    return NextResponse.json(
      { error: "Erro interno ao deletar." },
      { status: 500, headers: corsHeaders() }
    );
  }
}
