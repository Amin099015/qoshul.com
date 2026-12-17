// Auth — JWT sessiyalar (jose), httpOnly cookie, RBAC köməkçiləri
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET || "dev-secret-change-me"
);

export const SESSION_COOKIE = "qosul_session";
const SESSION_TTL_HOURS = 12;
const SETUP_TTL_MIN = 30;

export type SessionRole = "PARTNER_ADMIN" | "PARTNER_STAFF" | "SUPER_ADMIN";

export interface Session {
  uid: string; // user id
  email: string;
  role: SessionRole;
  partnerId?: string; // partnyorlar üçün
  fullName: string;
}

export interface SetupSession {
  purpose: "set-password";
  email: string;
  codeId: string;
  applicationId: string;
  type: "VENUE" | "TOUR";
  businessName: string;
}

async function sign(payload: Record<string, unknown>, ttl: string) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(SECRET);
}

async function verify<T>(token: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as T;
  } catch {
    return null;
  }
}

// --- Sessiya cookie idarəsi ---

export async function createSessionCookie(session: Session) {
  const token = await sign({ ...session, kind: "session" }, `${SESSION_TTL_HOURS}h`);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_HOURS * 3600,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function createSetupCookie(setup: SetupSession) {
  const token = await sign({ ...setup, kind: "set-password" }, `${SETUP_TTL_MIN}m`);
  const store = await cookies();
  store.set("qosul_setup", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SETUP_TTL_MIN * 60,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function readSetupCookie(): Promise<SetupSession | null> {
  const store = await cookies();
  const token = store.get("qosul_setup")?.value;
  if (!token) return null;
  const payload = await verify<SetupSession & { kind?: string }>(token);
  if (!payload || payload.kind !== "set-password") return null;
  const { kind, ...rest } = payload;
  void kind;
  return rest;
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verify<Session & { kind?: string }>(token);
  if (!payload || payload.kind !== "session") return null;
  const { kind, ...rest } = payload;
  void kind;
  return rest;
}

export async function clearSessionCookies() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete("qosul_setup");
}

// --- RBAC köməkçiləri (server-side, sərt yoxlama) ---

export async function requirePartner(): Promise<Session | null> {
  const s = await getSession();
  if (!s) return null;
  if (s.role !== "PARTNER_ADMIN" && s.role !== "PARTNER_STAFF") return null;
  if (!s.partnerId) return null;
  return s;
}

export async function requireSuperAdmin(): Promise<Session | null> {
  const s = await getSession();
  if (!s || s.role !== "SUPER_ADMIN") return null;
  return s;
}
