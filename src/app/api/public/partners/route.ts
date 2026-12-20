// GET /api/public/partners — İctimai partnyor vitrini
// Aktiv partnyorlar, loqo, tip və YALNIZ qeydiyyat məlumatları (kateqoriya, ünvan, statistika).
// QAYDA: işçi/komanda profilləri burada QƏTİYYƏN qaytarılmır.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type"); // "tour" | "venue" | undefined (hər ikisi)
  const limit = Math.min(parseInt(searchParams.get("limit") || "24", 10), 60);

  try {
    const partners = await prisma.partner.findMany({
      where: {
        status: "ACTIVE",
        ...(type ? { type: type.toUpperCase() } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      include: {
        owner: { select: { fullName: true, phone: true } },
        application: { select: { category: true, subcategory: true, addressText: true, phone: true, lat: true, lng: true, locationType: true, tableCount: true, capacity: true, areaSqm: true, openTime: true, closeTime: true, amenitiesJson: true, photosJson: true, fleetDescription: true } },
        venues: {
          where: { isPublished: true },
          select: { id: true, name: true, city: true, category: true, currentAvailableSeats: true, zones: { select: { totalTables: true } } },
        },
        tours: {
          where: { status: "PUBLISHED" },
          select: { id: true, title: true, city: true, priceAzn: true, seats: { select: { status: true } } },
        },
      },
    });

    const payload = partners.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type, // TOUR | VENUE
      logoUrl: p.logoUrl,
      verified: p.verifiedBadge,
      since: p.createdAt.toISOString(),
      category: p.application?.category ?? (p.type === "TOUR" ? "Tur şirkəti" : "Məkan"),
      subcategory: p.application?.subcategory ?? null,
      address: p.application?.addressText ?? null,
      phone: p.application?.phone ?? p.owner.phone ?? null,
      lat: p.application?.lat ?? null,
      lng: p.application?.lng ?? null,
      locationType: p.application?.locationType ?? null,
      tableCount: p.application?.tableCount ?? null,
      capacity: p.application?.capacity ?? null,
      tables: p.venues.reduce((acc, v) => acc + v.zones.reduce((a, z) => a + z.totalTables, 0), 0) || null,
      areaSqm: p.application?.areaSqm ?? null,
      openTime: p.application?.openTime ?? null,
      closeTime: p.application?.closeTime ?? null,
      amenities: (() => { try { const v = JSON.parse(p.application?.amenitiesJson || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } })(),
      photos: (() => { try { const v = JSON.parse(p.application?.photosJson || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } })(),
      fleetDescription: p.application?.fleetDescription ?? null,
      stats: {
        activeTours: p.tours.length,
        availableSeats: p.tours.reduce((acc, t) => acc + t.seats.filter((s) => s.status === "AVAILABLE").length, 0),
        venues: p.venues.length,
      },
    }));

    return NextResponse.json({ partners: payload, count: payload.length });
  } catch (err) {
    console.error("[qosul] /api/public/partners xətası:", err);
    return NextResponse.json({ error: "Partnyor vitrini hazırda mümkün deyil." }, { status: 500 });
  }
}
