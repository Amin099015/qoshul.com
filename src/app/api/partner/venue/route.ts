// /api/partner/venue — Məkan & Masa İdarəetməsi (Bölmə 7.3)
// GET — məkan + zonalar + kampaniyalar | PATCH — canlı mövcudluq yeniləməsi | POST — kampaniya yarat
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const venues = await prisma.venue.findMany({
    where: { partnerId: session.partnerId! },
    include: { zones: true, events: { orderBy: { createdAt: "desc" }, take: 20 } },
  });

  return NextResponse.json(
    venues.map((v) => ({
      id: v.id,
      name: v.name,
      city: v.city,
      category: v.category,
      openTime: v.openTime,
      closeTime: v.closeTime,
      capacity: v.capacity,
      currentAvailableSeats: v.currentAvailableSeats,
      tableCount: v.tableCount,
      areaSqm: v.areaSqm,
      locationType: v.locationType,
      address: v.address,
      photos: JSON.parse(v.photosJson || "[]"),
      amenities: JSON.parse(v.amenitiesJson || "[]"),
      zones: v.zones.map((z) => ({ id: z.id, name: z.name, totalTables: z.totalTables, availableTables: z.availableTables })),
      events: v.events.map((e) => ({
        id: e.id, title: e.title, description: e.description, kind: e.kind,
        startAt: e.startAt?.toISOString() ?? null, status: e.status,
        createdAt: e.createdAt.toISOString(),
      })),
    }))
  );
}

const campaignSchema = z.object({
  venueId: z.string().uuid(),
  title: z.string().trim().min(3, "Kampaniya başlığı ən azı 3 simvol olmalıdır").max(120),
  description: z.string().trim().max(500).optional(),
  kind: z.enum(["CAMPAIGN", "EVENT"]),
  startAt: z.string().optional(),
});

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = campaignSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Kampaniya məlumatları yanlışdır." }, { status: 400 });
  const d = parsed.data;

  const venue = await prisma.venue.findFirst({ where: { id: d.venueId, partnerId: session.partnerId! } });
  if (!venue) return NextResponse.json({ error: "Məkan tapılmadı." }, { status: 404 });

  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId! } });
  if (partner?.status === "SUSPENDED") {
    return NextResponse.json({ error: "Dayandırılmış partnyor elan yarada bilməz." }, { status: 403 });
  }

  const ev = await prisma.venueEvent.create({
    data: {
      venueId: d.venueId,
      title: d.title,
      description: d.description,
      kind: d.kind,
      startAt: d.startAt ? new Date(d.startAt) : null,
      status: "PUBLISHED", // Vebdə yaradılan kimi tətbiqdəki vahid event lentinə düşür
    },
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "CAMPAIGN_CREATED",
    entityType: "venue_event",
    entityId: ev.id,
    metadata: { title: ev.title, venue: venue.name },
  });

  return NextResponse.json({ ok: true, message: "Kampaniya dərc edildi — tətbiqin event lentinə düşdü." }, { status: 201 });
}

const schema = z.object({
  venueId: z.string().uuid(),
  currentAvailableSeats: z.number().int().min(0),
  zoneUpdates: z
    .array(z.object({ id: z.string().uuid(), availableTables: z.number().int().min(0) }))
    .optional(),
});

export async function PATCH(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Məkan mövcudluq məlumatları yanlışdır." }, { status: 400 });
  const d = parsed.data;

  const venue = await prisma.venue.findFirst({ where: { id: d.venueId, partnerId: session.partnerId! } });
  if (!venue) return NextResponse.json({ error: "Məkan tapılmadı." }, { status: 404 });
  if (d.currentAvailableSeats > venue.capacity) {
    return NextResponse.json({ error: `Boş yer sayı ümumi tutumdan (${venue.capacity}) böyük ola bilməz.` }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.venue.update({
      where: { id: venue.id },
      data: { currentAvailableSeats: d.currentAvailableSeats },
    }),
    ...(d.zoneUpdates?.map((z) =>
      prisma.zone.update({
        where: { id: z.id },
        data: { availableTables: Math.min(z.availableTables, 999) },
      })
    ) ?? []),
  ]);

  return NextResponse.json({ ok: true, currentAvailableSeats: d.currentAvailableSeats });
}
