import crypto from "crypto";

const SECRET_KEY = process.env.JWT_SECRET_KEY || "erika-admin-secret-key-2026";
function getDerivedKey(): Buffer {
  return crypto.createHash("sha256").update(SECRET_KEY).digest();
}
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}
export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}
export function encryptToken(data: Record<string, unknown>): string {
  const iv = crypto.randomBytes(16);
  const key = getDerivedKey();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  let encrypted = cipher.update(JSON.stringify(data), "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${encrypted}.${authTag.toString("hex")}`;
}

export function decryptToken(token: string): Record<string, unknown> | null {
  try {
    const [ivHex, encrypted, authTagHex] = token.split(".");

    if (!ivHex || !encrypted || !authTagHex) {
      return null;
    }

    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const key = getDerivedKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);

    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return JSON.parse(decrypted) as Record<string, unknown>;
  } catch {
    return null;
  }
}
