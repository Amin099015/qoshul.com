// GET /api/partner/dashboard — Dashboard üçün KPI + abunəlik + canlı fəaliyyət lenti (Bölmə 7.1)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { daysUntil } from "@/lib/utils";

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const partner = await prisma.partner.findUnique({
    where: { id: session.partnerId! },
    include: {
      subscriptions: { where: { status: "ACTIVE" }, include: { plan: true }, orderBy: { endAt: "desc" }, take: 1 },
      tours: { include: { seats: { select: { status: true } } } },
      venues: true,
    },
  });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  if (partner.status === "SUSPENDED") {
    return NextResponse.json({ suspended: true, partner: { name: partner.name, type: partner.type } });
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // Bu günün yeni rezervasiyaları
  const [todayReservations, lastActivity] = await Promise.all([
    prisma.reservation.count({
      where: {
        targetType: partner.type === "TOUR" ? "TOUR" : "VENUE",
        targetId: { in: partner.type === "TOUR" ? partner.tours.map((t) => t.id) : partner.venues.map((v) => v.id) },
        createdAt: { gte: todayStart },
        status: { not: "CANCELLED" },
      },
    }),
    prisma.reservation.findMany({
      where: {
        targetType: partner.type === "TOUR" ? "TOUR" : "VENUE",
        targetId: { in: partner.type === "TOUR" ? partner.tours.map((t) => t.id) : partner.venues.map((v) => v.id) },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  // KPI hesabla
  const publishedTours = partner.tours.filter((t) => t.status === "PUBLISHED");
  let totalSeats = 0, taken = 0, available = 0;
  for (const t of publishedTours) {
    for (const s of t.seats) {
      totalSeats++;
      if (s.status === "BOOKED") taken++;
      if (s.status === "AVAILABLE") available++;
    }
  }
  const venueAvailable = partner.venues.reduce((acc, v) => acc + v.currentAvailableSeats, 0);

  const activeListings = publishedTours.length + partner.venues.filter((v) => v.isPublished).length;
  const occupancy = totalSeats > 0 ? Math.round((taken / totalSeats) * 100) : partner.venues.length > 0 ? Math.round(Math.max(0, (1 - venueAvailable / Math.max(1, partner.venues.reduce((a, v) => a + v.capacity, 0))) * 100)) : 0;

  const sub = partner.subscriptions[0];
  const daysLeft = sub ? daysUntil(sub.endAt) : null;

  return NextResponse.json({
    partner: {
      id: partner.id,
      name: partner.name,
      type: partner.type,
      status: partner.status,
      logoUrl: partner.logoUrl,
      verifiedBadge: partner.verifiedBadge,
    },
    kpis: {
      todayReservations,
      activeListings,
      occupancy,
      availableSeats: partner.type === "TOUR" ? available : venueAvailable,
    },
    subscription: sub
      ? {
          planName: sub.plan.name,
          planCode: sub.plan.code,
          endAt: sub.endAt.toISOString(),
          daysLeft,
          amount: sub.amountAzn,
          warning: daysLeft !== null && daysLeft <= 7,
        }
      : null,
    activity: lastActivity.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      seatNumber: r.seatNumber,
      source: r.source,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
