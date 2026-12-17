// GET /api/public/stats — Sosial Sübut (Canlı Statistika) — Bölmə 4.2
// Rəqəmlər bazadan dinamik gəlir.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [activeTours, activeVenues, partners, monthReservations, publishedToursWithSeats, venueSeats] =
    await Promise.all([
      prisma.tour.count({ where: { status: "PUBLISHED", endDatetime: { gte: now } } }),
      prisma.venue.count({ where: { isPublished: true } }),
      prisma.partner.count({ where: { status: "ACTIVE" } }),
      prisma.reservation.count({ where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } } }),
      prisma.tour.findMany({
        where: { status: "PUBLISHED" },
        select: { seats: { select: { status: true } } },
      }),
      prisma.venue.aggregate({ _avg: { currentAvailableSeats: true }, _sum: { capacity: true, currentAvailableSeats: true } }),
    ]);

  // Orta doluluq artımı: turlarda tutulmuş oturacaqların faizi + məkanlarda boş yerlər
  let totalSeats = 0;
  let takenSeats = 0;
  for (const t of publishedToursWithSeats) {
    for (const s of t.seats) {
      totalSeats++;
      if (s.status === "BOOKED") takenSeats++;
    }
  }
  const tourOccupancy = totalSeats > 0 ? Math.round((takenSeats / totalSeats) * 100) : 0;

  return NextResponse.json(
    {
      activeEvents: activeTours + activeVenues,
      verifiedPartners: partners,
      monthlyJoins: monthReservations,
      avgOccupancy: tourOccupancy,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
