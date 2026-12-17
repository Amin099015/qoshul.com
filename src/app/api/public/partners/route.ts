// GET /api/public/partners — İctimai partnyor vitrini: partnyorlar və komandaları
// Aktiv partnyorlar, loqo, tip, statistika və işçi profilləri (şəkil, ad, vəzifə, bio).
// QEYD: B2B qayda — burada satış/səbət elementi YOXDUR, sadəcə tanıtım profilləri.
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
        application: { select: { category: true, subcategory: true, addressText: true } },
        staff: {
          where: { fullName: { not: null } },
          orderBy: [{ isActive: "desc" }, { role: "asc" }],
          select: {
            id: true,
            fullName: true,
            position: true,
            photoUrl: true,
            bio: true,
            role: true,
            isActive: true,
          },
        },
        venues: {
          where: { isPublished: true },
          select: { id: true, name: true, city: true, category: true, currentAvailableSeats: true },
        },
        tours: {
          where: { status: "PUBLISHED" },
          select: { id: true, title: true, city: true, priceAzn: true },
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
      contactPerson: p.owner.fullName,
      phone: p.owner.phone,
      stats: {
        activeTours: p.tours.length,
        venues: p.venues.length,
        staff: p.staff.length,
      },
      staff: p.staff.map((s) => ({
        id: s.id,
        fullName: s.fullName,
        position: s.position,
        photoUrl: s.photoUrl,
        bio: s.bio,
        role: s.role, // MANAGER | CHECKIN_STAFF
        active: s.isActive,
      })),
    }));

    return NextResponse.json({ partners: payload, count: payload.length });
  } catch (err) {
    console.error("[qosul] /api/public/partners xətası:", err);
    return NextResponse.json({ error: "Partnyor vitrini hazırda mümkün deyil." }, { status: 500 });
  }
}
