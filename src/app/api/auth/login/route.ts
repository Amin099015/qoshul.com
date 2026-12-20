// POST /api/auth/login — Partnyor / Super Admin standart girişi (Tab 2)
// Rate limit: 5 səhv cəhd → 15 dəq blok.
import { NextResponse } from "next/server";
import { z } from "zod";
import { scryptSync } from "crypto";
import { prisma } from "@/lib/prisma";
import { createSessionCookie } from "@/lib/auth";
import { checkRateLimit, recordAttempt } from "@/lib/ratelimit";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

function verifyPassword(plain: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(plain, salt, 64).toString("hex");
  return candidate === hash;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "E-poçt və şifrəni daxil edin." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

  const rl = await checkRateLimit({ email, ip, attempt: "LOGIN" });
  if (rl.blocked) {
    return NextResponse.json(
      { error: "Çoxlu səhv cəhd — giriş 15 dəqiqəlik bloklandı.", blockedMinutes: Math.ceil(rl.retryAfterMs / 60000) },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user?.passwordHash && verifyPassword(parsed.data.password, user.passwordHash);

  if (!user || !ok) {
    await recordAttempt({ email, ip, attempt: "LOGIN", success: false });
    return NextResponse.json({ error: "E-poçt və ya şifrə yanlışdır.", remaining: rl.remaining - 1 }, { status: 401 });
  }

  if (user.role === "USER") {
    return NextResponse.json({ error: "Bu hesab veb üçün deyil — Qoshul mobil tətbiqindən daxil olun." }, { status: 403 });
  }

  await recordAttempt({ email, ip, attempt: "LOGIN", success: true });

  let partnerId: string | undefined;
  if (user.role === "PARTNER_ADMIN") {
    const p = await prisma.partner.findFirst({ where: { ownerUserId: user.id } });
    partnerId = p?.id;
  }

  await createSessionCookie({
    uid: user.id,
    email: user.email,
    role: user.role as "PARTNER_ADMIN" | "PARTNER_STAFF" | "SUPER_ADMIN",
    partnerId,
    fullName: user.fullName,
  });

  return NextResponse.json({
    ok: true,
    role: user.role,
    redirect: user.role === "SUPER_ADMIN" ? "/super-admin" : "/panel",
  });
}
