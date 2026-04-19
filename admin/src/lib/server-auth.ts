import { cookies } from "next/headers";
import { decryptToken } from "./auth";
import type { AdminRole } from "./types";

export type AuthContext = {
  id: string;
  username: string;
  fullName: string;
  role: AdminRole;
};

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("adminToken")?.value;

  if (!token) {
    return null;
  }

  const decoded = decryptToken(token);
  
  if (!decoded) {
    return null;
  }

  return decoded as AuthContext;
}

export function requireAuth(auth: AuthContext | null): AuthContext {
  if (!auth) {
    throw new Error("UNAUTHORIZED");
  }
  return auth;
}

export function requireAdminRole(auth: AuthContext | null): AuthContext {
  const context = requireAuth(auth);
  if (context.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return context;
}

export function requireAnalystOrAdminRole(auth: AuthContext | null): AuthContext {
  const context = requireAuth(auth);
  if (context.role !== "analyst" && context.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return context;
}
