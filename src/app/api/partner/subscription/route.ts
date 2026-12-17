// GET /api/partner/subscription — Aktiv paket, limitlər, ödəniş tarixçəsi (Bölmə 7.5)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const partnerId = session.partnerId!;
  const [partner, sub, allPlans, payments, activeListings] = await Promise.all([
    prisma.partner.findUnique({ where: { id: partnerId } }),
    prisma.subscription.findFirst({
      where: { partnerId, status: "ACTIVE" },
      include: { plan: true, payments: true },
      orderBy: { endAt: "desc" },
    }),
    prisma.plan.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.payment.findMany({
      where: { subscription: { partnerId } },
      orderBy: { paidAt: "desc" },
      take: 50,
    }),
    (async () => ({
      tours: await prisma.tour.count({ where: { partnerId, status: "PUBLISHED" } }),
      venues: await prisma.venue.count({ where: { partnerId, isPublished: true } }),
      staff: await prisma.partnerStaff.count({ where: { partnerId, isActive: true } }),
    }))(),
  ]);

  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const features = sub ? JSON.parse(sub.plan.featuresJson || "{}") : {};

  return NextResponse.json({
    partner: { name: partner.name, type: partner.type, status: partner.status },
    subscription: sub
      ? {
          planName: sub.plan.name,
          planCode: sub.plan.code,
          status: sub.status,
          startAt: sub.startAt.toISOString(),
          endAt: sub.endAt.toISOString(),
          amountAzn: sub.amountAzn,
        }
      : null,
    limits: {
      maxActiveListings: features.maxActiveListings ?? null,
      maxStaff: features.maxStaff ?? null,
      usedActiveListings: activeListings.tours + activeListings.venues,
      usedStaff: activeListings.staff,
    },
    plans: allPlans.map((p) => ({
      code: p.code,
      name: p.name,
      monthlyPrice: p.monthlyPrice,
      yearlyPrice: p.yearlyPrice,
      popular: p.popular,
      features: JSON.parse(p.featuresJson || "{}").features ?? [],
    })),
    payments: payments.map((p) => ({
      id: p.id,
      amountAzn: p.amountAzn,
      method: p.method,
      receiptNo: p.receiptNo,
      paidAt: p.paidAt.toISOString(),
    })),
  });
}
