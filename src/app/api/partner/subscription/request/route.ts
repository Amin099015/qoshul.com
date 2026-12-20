// POST /api/partner/subscription/request — paket seçib "Ödəniş məlumatı al".
// Stripe/kart ödənişi YOXDUR: sorğu PENDING yazılır, partnyora rəsmi e-poçt
// göndərilir, komanda bank kartı məlumatlarını e-poçtla çatdırır.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sendPaymentRequestEmail, notifyTeamOfPaymentRequest } from "@/lib/email";
import { randomBytes } from "crypto";

const schema = z.object({ planCode: z.string().trim().min(3).max(40) });

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Paket seçimi yanlışdır." }, { status: 400 });

  const partner = await prisma.partner.findUnique({
    where: { id: session.partnerId! },
    include: { owner: true },
  });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });
  const plan = await prisma.plan.findUnique({ where: { code: parsed.data.planCode } });
  if (!plan) return NextResponse.json({ error: "Paket tapılmadı." }, { status: 404 });
  const isVenue = partner.type === "VENUE";
  const validPrefix = isVenue ? "VENUE_" : "TOUR_";
  if (!plan.code.startsWith(validPrefix)) {
    return NextResponse.json({ error: "Bu paket sizin biznes növünə uyğun deyil." }, { status: 400 });
  }

  // Eyni paket üçün gözləyən sorğu varsa təkrar yaratma
  const existing = await prisma.payment.findFirst({
    where: { status: "PENDING", subscription: { partnerId: partner.id, planId: plan.id } },
    include: { subscription: true },
    orderBy: { createdAt: "desc" },
  });
  if (existing) {
    return NextResponse.json({
      ok: true,
      already: true,
      request: { id: existing.id, planName: plan.name, amountAzn: existing.amountAzn, receiptNo: existing.receiptNo },
      message: "Bu paket üçün gözləyən sorğu artıq var.",
    });
  }

  const now = new Date();
  const subscription = await prisma.subscription.create({
    data: { partnerId: partner.id, planId: plan.id, status: "PENDING", startAt: now, endAt: now, amountAzn: plan.monthlyPrice },
  });
  const receiptNo = `QSL-PR-${randomBytes(4).toString("hex").toUpperCase()}`;
  const payment = await prisma.payment.create({
    data: { subscriptionId: subscription.id, amountAzn: plan.monthlyPrice, method: "TRANSFER", receiptNo, status: "PENDING", paidAt: now },
  });

  const ownerEmail = partner.owner?.email ?? session.email;
  await sendPaymentRequestEmail({
    email: ownerEmail,
    partnerName: partner.name,
    planName: plan.name,
    amountAzn: plan.monthlyPrice,
    receiptNo,
  });
  await notifyTeamOfPaymentRequest({ partnerName: partner.name, planName: plan.name, amountAzn: plan.monthlyPrice });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "PAYMENT_REQUESTED",
    entityType: "payment",
    entityId: payment.id,
    metadata: { plan: plan.code, amount: plan.monthlyPrice, receiptNo },
  });

  return NextResponse.json({
    ok: true,
    request: {
      id: payment.id,
      planName: plan.name,
      planCode: plan.code,
      amountAzn: plan.monthlyPrice,
      receiptNo,
      requestedAt: now.toISOString(),
    },
    message: "Ödəniş sorğusu göndərildi — bank kartı məlumatları rəsmi e-poçtla göndəriləcək.",
  });
}
