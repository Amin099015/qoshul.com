// POST /api/partner/settings/password — Şifrə dəyişmə (Bölmə 7: Tənzimləmələr)
import { NextResponse } from "next/server";
import { z } from "zod";
import { scryptSync, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "Yeni şifrə ən azı 8 simvol olmalıdır"),
});

function verify(plain: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return scryptSync(plain, salt, 64).toString("hex") === hash;
}

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Şifrə məlumatlarını yoxlayın." }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: session.uid } });
  if (!user?.passwordHash || !verify(parsed.data.currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: "Hazırkı şifrə yanlışdır." }, { status: 401 });
  }

  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(parsed.data.newPassword, salt, 64).toString("hex");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: `${salt}:${hash}` } });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "PASSWORD_CHANGED",
    entityType: "user",
    entityId: user.id,
  });

  return NextResponse.json({ ok: true, message: "Şifrəniz yeniləndi." });
}
