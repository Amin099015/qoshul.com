// POST /api/auth/verify-code — Kodla Giriş (Tab 1: Təsdiq kodum var)
// Kod + e-poçt uyğunluğu yoxlanılır → şifrə yaratma sessiyası açılır.
// Təhlükəsizlik: 5 səhv cəhd → 15 dəq blok. Kod SHA-256 hash ilə müqayisə olunur.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashCode, normalizeCode } from "@/lib/codes";
import { checkRateLimit, recordAttempt } from "@/lib/ratelimit";
import { createSetupCookie } from "@/lib/auth";

const schema = z.object({
  email: z.string().email(),
  code: z.string().min(4).max(20),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "E-poçt və təsdiq kodu sahələrini doldurun." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const code = normalizeCode(parsed.data.code);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

  // Rate limit yoxlaması
  const rl = await checkRateLimit({ email, ip, attempt: "CODE" });
  if (rl.blocked) {
    return NextResponse.json(
      { error: "Çoxlu səhv cəhd aşkarlandı — giriş 15 dəqiqəlik bloklandı. Bir azdan yenidən cəhd edin.", blockedMinutes: Math.ceil(rl.retryAfterMs / 60000) },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  // Kodu tap: e-poçta bağlı, istifadə edilməmiş, vaxtı keçməmiş
  const candidates = await prisma.approvalCode.findMany({
    where: { boundEmail: email, usedAt: null },
    include: { application: true },
  });

  const match = candidates.find((c) => c.codeHash === hashCode(code));

  if (!match) {
    await recordAttempt({ email, ip, attempt: "CODE", success: false });
    const rl2 = await checkRateLimit({ email, ip, attempt: "CODE" });
    return NextResponse.json(
      {
        error: "Təsdiq kodu yanlışdır və ya bu e-poçta bağlı deyil.",
        remaining: rl2.remaining,
        ...(rl2.blocked ? { warning: "Bir sonrakı səhv cəhd girişi 15 dəqiqəlik bloklayacaq." } : {}),
      },
      { status: 401 }
    );
  }

  if (match.expiresAt < new Date()) {
    await recordAttempt({ email, ip, attempt: "CODE", success: false });
    return NextResponse.json(
      { error: "Təsdiq kodunun vaxtı bitib (72 saat). Qoshul komandası ilə əlaqə saxlayın." },
      { status: 410 }
    );
  }

  await recordAttempt({ email, ip, attempt: "CODE", success: true });

  // Şifrə təyin etmə sessiyası (30 dəq)
  await createSetupCookie({
    purpose: "set-password",
    email,
    codeId: match.id,
    applicationId: match.applicationId,
    type: match.application.type as "VENUE" | "TOUR",
    businessName: match.application.businessName,
  });

  return NextResponse.json({
    ok: true,
    step: "set-password",
    message: "Kod təsdiqləndi. Artıq daimi şifrənizi təyin edin.",
  });
}
