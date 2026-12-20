// POST /api/auth/set-password — Kod təsdiqləndikdən sonra daimi şifrə yaratma
// Partnyor user + partner hesabı yaradılır, kod 'İstifadə edildi' kimi bağlanır.
import { NextResponse } from "next/server";
import { z } from "zod";
import { scryptSync, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { readSetupCookie, createSessionCookie } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({
  password: z.string().min(8, "Şifrə ən azı 8 simvol olmalıdır"),
  confirmPassword: z.string(),
  fullName: z.string().trim().min(2, "Ad və soyad daxil edin"),
  phone: z.string().trim().optional(),
});

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function POST(req: Request) {
  const setup = await readSetupCookie();
  if (!setup) {
    return NextResponse.json({ error: "Əvvəlcə təsdiq kodu ilə yoxlanın. Sessiya vaxtı bitmiş ola bilər." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Şifrə məlumatlarını yoxlayın." }, { status: 400 });
  }
  if (parsed.data.password !== parsed.data.confirmPassword) {
    return NextResponse.json({ error: "Şifrələr üst-üstə düşmür." }, { status: 400 });
  }

  // Kod hələ də istifadə edilməyib?
  const code = await prisma.approvalCode.findUnique({
    where: { id: setup.codeId },
    include: { application: true },
  });
  if (!code || code.usedAt) {
    return NextResponse.json({ error: "Bu təsdiq kodu artıq istifadə edilib." }, { status: 409 });
  }

  // Eyni e-poçtla user artıq varsa — kod təkrar istifadə qorunması
  const existing = await prisma.user.findUnique({ where: { email: setup.email } });

  const user =
    existing ??
    (await prisma.user.create({
      data: {
        email: setup.email,
        passwordHash: hashPassword(parsed.data.password),
        role: "PARTNER_ADMIN",
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
      },
    }));

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash: hashPassword(parsed.data.password), fullName: parsed.data.fullName },
    });
  }

  // Partner qeydi
  let partner = await prisma.partner.findFirst({ where: { ownerUserId: user.id } });
  if (!partner) {
    partner = await prisma.partner.create({
      data: {
        applicationId: setup.applicationId,
        ownerUserId: user.id,
        type: setup.type,
        name: setup.businessName,
        verifiedBadge: true,
        status: "ACTIVE",
      },
    });

    // Məkan müraciətidirsə — Venue qeydini də yarat
    const app = code.application;
    if (app && app.type === "VENUE" && app.status === "APPROVED") {
      await prisma.venue.create({
        data: {
          partnerId: partner.id,
          name: app.businessName,
          city: app.addressText.includes("Bakı") ? "Bakı" : "Bakı",
          address: app.addressText,
          lat: app.lat ?? 40.4093,
          lng: app.lng ?? 49.8671,
          category: app.category ?? "Restoran",
          subcategory: app.subcategory,
          locationType: app.locationType ?? null,
          tableCount: app.tableCount ?? null,
          capacity: app.capacity ?? 50,
          areaSqm: app.areaSqm ?? 100,
          openTime: app.openTime ?? "10:00",
          closeTime: app.closeTime ?? "23:00",
          currentAvailableSeats: Math.min(10, app.capacity ?? 50),
          amenitiesJson: app.amenitiesJson ?? "[]",
          photosJson: app.photosJson,
          isPublished: true,
        },
      });
    }
  }

  // Kodu bağla: 'İstifadə edildi' (used=true)
  await prisma.approvalCode.update({ where: { id: code.id }, data: { usedAt: new Date() } });

  // Sessiya aç
  await createSessionCookie({
    uid: user.id,
    email: user.email,
    role: "PARTNER_ADMIN",
    partnerId: partner.id,
    fullName: user.fullName,
  });

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "PARTNER_ACTIVATED",
    entityType: "partner",
    entityId: partner.id,
    metadata: { businessName: partner.name },
  });

  return NextResponse.json({ ok: true, step: "panel", message: "Şifrəniz təyin edildi. Admin panelə keçirilir..." });
}
