// GET /api/public/showcase — İctimai vitrin: aktiv turlar və məkanlar
// Filtrlər: növ (tour/venue), şəhər, kateqoriya, tarix (bu gündən sonra), qiymət aralığı
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sweepExpiredHolds } from "@/lib/seats";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type"); // "tour" | "venue" | undefined (hər ikisi)
  const city = searchParams.get("city");
  const category = searchParams.get("category");
  const fromDate = searchParams.get("date");
  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  const limit = Math.min(parseInt(searchParams.get("limit") || "24", 10), 60);

  const [tours, venues] = await Promise.all([
    (async () => {
      if (type === "venue") return [];
      await sweepExpiredHolds();
      return prisma.tour.findMany({
        where: {
          status: "PUBLISHED",
          ...(city ? { city } : {}),
          ...(category ? { category } : {}),
          ...(fromDate ? { startDatetime: { gte: new Date(fromDate) } } : {}),
          ...(minPrice || maxPrice
            ? {
                priceAzn: {
                  ...(minPrice ? { gte: parseFloat(minPrice) } : {}),
                  ...(maxPrice ? { lte: parseFloat(maxPrice) } : {}),
                },
              }
            : {}),
        },
        orderBy: { startDatetime: "asc" },
        take: limit,
        include: {
          partner: { select: { name: true, verifiedBadge: true } },
          busLayout: { select: { totalSeats: true } },
          seats: { select: { status: true } },
        },
      });
    })(),
    (async () => {
      if (type === "tour") return [];
      return prisma.venue.findMany({
        where: {
          isPublished: true,
          ...(city ? { city } : {}),
          ...(category ? { category } : {}),
        },
        orderBy: { currentAvailableSeats: "desc" },
        take: limit,
        include: { partner: { select: { name: true, verifiedBadge: true } } },
      });
    })(),
  ]);

  const tourPayload = tours.map((t) => ({
    id: t.id,
    title: t.title,
    partnerName: t.partner.name,
    verified: t.partner.verifiedBadge,
    category: t.category,
    city: t.city,
    priceAzn: t.priceAzn,
    startDatetime: t.startDatetime.toISOString(),
    coverUrl: t.coverUrl,
    totalSeats: t.busLayout?.totalSeats ?? 0,
    availableSeats: t.seats.filter((s) => s.status === "AVAILABLE").length,
    // Toplanış nöqtəsi — 3-lü xəritə seçimi üçün
    lat: t.startLat ?? null,
    lng: t.startLng ?? null,
  }));

  const venuePayload = venues.map((v) => ({
    id: v.id,
    name: v.name,
    partnerName: v.partner.name,
    verified: v.partner.verifiedBadge,
    category: v.category,
    city: v.city,
    locationType: v.locationType,
    openTime: v.openTime,
    closeTime: v.closeTime,
    coverUrl: v.photosJson ? JSON.parse(v.photosJson)[0] ?? null : null,
    availableSeats: v.currentAvailableSeats,
    // Xəritə konumu — 3-lü xəritə seçimi üçün
    lat: v.lat ?? null,
    lng: v.lng ?? null,
  }));

  return NextResponse.json(
    { tours: tourPayload, venues: venuePayload },
    { headers: { "Cache-Control": "no-store" } }
  );
}
