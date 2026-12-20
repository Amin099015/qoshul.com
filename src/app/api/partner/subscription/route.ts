// GET /api/partner/subscription — abunəlik, 30 günlük müddət, pending çek,
// ödəniş tarixçəsi və Rust `pricing_plans` (yalnız vahid mənbə).
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { getPricing, plansForType } from "@/lib/pricing";
import { runDueReminders } from "@/lib/reminders";

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  // Xatırlatmalar / bitmə yoxlaması — panel açılarkən avtomatik
  await runDueReminders();

  const partnerId = session.partnerId!;
  const pricing = await getPricing();

  const [partner, sub, pendingSubs, payments, activeListings] = await Promise.all([
    prisma.partner.findUnique({ where: { id: partnerId } }),
    prisma.subscription.findFirst({
      where: { partnerId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { endAt: "desc" },
    }),
    prisma.subscription.findMany({
      where: { partnerId, status: "PENDING" },
      include: { plan: true, payments: { where: { status: "PENDING" }, orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { subscription: { partnerId } },
      include: { subscription: { include: { plan: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    (async () => ({
      tours: await prisma.tour.count({ where: { partnerId, status: "PUBLISHED" } }),
      venues: await prisma.venue.count({ where: { partnerId, isPublished: true } }),
      staff: await prisma.partnerStaff.count({ where: { partnerId, isActive: true } }),
    }))(),
  ]);

  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const features = sub ? JSON.parse(sub.plan.featuresJson || "{}") : {};
  const daysLeft = sub ? Math.max(0, Math.ceil((sub.endAt.getTime() - Date.now()) / 86400000)) : null;

  const pendingPayment = pendingSubs
    .flatMap((s) => s.payments.map((p) => ({ sub: s, payment: p })))
    .sort((a, b) => b.payment.createdAt.getTime() - a.payment.createdAt.getTime())[0];

  return NextResponse.json({
    partner: { name: partner.name, type: partner.type, status: partner.status },
    subscription: sub
      ? {
          planName: sub.plan.name,
          planCode: sub.plan.code,
          perLeadQapik: sub.plan.perLeadQapik,
          status: sub.status,
          startAt: sub.startAt.toISOString(),
          endAt: sub.endAt.toISOString(),
          amountAzn: sub.amountAzn,
          daysLeft,
        }
      : null,
    pending: pendingPayment
      ? {
          paymentId: pendingPayment.payment.id,
          planName: pendingPayment.sub.plan.name,
          planCode: pendingPayment.sub.plan.code,
          amountAzn: pendingPayment.payment.amountAzn,
          receiptNo: pendingPayment.payment.receiptNo,
          requestedAt: pendingPayment.payment.createdAt.toISOString(),
          note: pendingPayment.payment.note ?? null,
        }
      : null,
    limits: {
      maxActiveListings: features.maxActiveListings ?? null,
      maxStaff: features.maxStaff ?? null,
      usedActiveListings: activeListings.tours + activeListings.venues,
      usedStaff: activeListings.staff,
    },
    plans: plansForType(pricing, partner.type),
    periodDays: pricing.periodDays,
    payments: payments.map((p) => ({
      id: p.id,
      amountAzn: p.amountAzn,
      method: p.method,
      receiptNo: p.receiptNo,
      paidAt: p.paidAt.toISOString(),
      confirmedAt: p.confirmedAt?.toISOString() ?? null,
      status: p.status,
      note: p.note ?? null,
      planName: p.subscription.plan.name,
      planCode: p.subscription.plan.code,
    })),
    notice:
      "Qoshul-da ödənişlər rəsmi e-poçt üzərindən bank kartı köçürməsi və çek təsdiqi ilə həyata keçirilir. Təsdiqdən sonra admin paneliniz 30 gün ərzində tam aktiv olur.",
  });
}
