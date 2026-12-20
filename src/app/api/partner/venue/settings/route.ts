// PATCH /api/partner/venue/settings — qeydiyyat məlumatlarının paneldən redaktəsi
// (tutum, masa sayı, sahə, yerləşmə növü, iş saatları, xüsusiyyətlər)
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { AMENITIES } from "@/lib/constants";

const schema = z.object({
  capacity: z.number().int().min(1).max(10000),
  areaSqm: z.number().min(0).max(100000),
  tableCount: z.number().int().min(0).max(2000),
  locationType: z.enum(["INDOOR", "OUTDOOR", "BOTH", "SEASONAL"]).nullable().optional(),
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  amenitiesJson: z.string().refine((s) => {
    try { const v = JSON.parse(s); return Array.isArray(v) && v.every((x) => (AMENITIES as readonly string[]).includes(x)); } catch { return false; }
  }, "Xüsusiyyətlər siyahısı yanlışdır"),
});

export async function PATCH(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Məkan məlumatları yanlışdır." }, { status: 400 });
  }
  const d = parsed.data;

  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId! } });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });
  if (partner.type !== "VENUE") {
    return NextResponse.json({ error: "Bu bölmə yalnız məkan partnyorları üçündür." }, { status: 403 });
  }

  const venue = await prisma.venue.findFirst({ where: { partnerId: partner.id } });
  if (!venue) return NextResponse.json({ error: "Məkan tapılmadı." }, { status: 404 });
  if (d.capacity < venue.currentAvailableSeats) {
    return NextResponse.json({ error: "Ümumi tutum canlı boş yer sayından az ola bilməz." }, { status: 400 });
  }

  await prisma.venue.update({
    where: { id: venue.id },
    data: {
      capacity: d.capacity,
      areaSqm: d.areaSqm,
      tableCount: d.tableCount,
      locationType: d.locationType ?? venue.locationType,
      openTime: d.openTime,
      closeTime: d.closeTime,
      amenitiesJson: d.amenitiesJson,
    },
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "VENUE_SETTINGS_UPDATED",
    entityType: "venue",
    entityId: venue.id,
    metadata: { capacity: d.capacity, tableCount: d.tableCount, locationType: d.locationType },
  });

  return NextResponse.json({ ok: true, message: "Məkan məlumatları yeniləndi — tətbiqdə dərhal görünür." });
}
