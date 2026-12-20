import crypto from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { dbStore, toPublicUser } from "@/lib/db/store";
import type { PublicUser } from "@/types/cv";

const SESSION_COOKIE = "cv_intel_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 gün

function getSecret(): string {
  return (
    process.env.APP_SESSION_SECRET ||
    "cv-intelligence-dev-secret-change-in-production-32chars"
  );
}

interface SessionPayload {
  uid: string;
  email?: string;
  fullName?: string;
  role: "user" | "admin";
  exp: number;
}

export function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.uid || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function createSessionCookie(user: {
  id: string;
  email?: string;
  fullName?: string;
  role: "user" | "admin";
}): Promise<void> {
  const token = signSessionToken({
    uid: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const user = dbStore.findUserById(payload.uid);
  if (user) return toPublicUser(user);

  // Serverless cross-container fallback: trust cryptographically signed HMAC token
  if (payload.email) {
    const now = new Date().toISOString();
    return {
      id: payload.uid,
      email: payload.email,
      fullName: payload.fullName || payload.email.split("@")[0],
      role: payload.role,
      targetRole: "",
      kvkkConsentAccepted: true,
      kvkkConsentAt: now,
      dataRetentionDays: 365,
      createdAt: now,
      updatedAt: now,
    };
  }
  return null;
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}
