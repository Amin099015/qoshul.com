// POST /api/partner/subscription/upgrade — 'Paketi yüksəlt' (Bölmə 7.5)
// Yerli bank kartı / köçürmə ilə ödəniş (simulyasiya) → yeni abunəlik + qəbz + e-poçt.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sendSubscriptionEmail } from "@/lib/email";
import { randomBytes } from "crypto";

const schema = z.object({
  planCode: z.enum(["STARTER", "PRO", "ENTERPRISE"]),
  period: z.enum(["monthly", "yearly"]).default("monthly"),
  method: z.enum(["CARD", "TRANSFER"]).default("CARD"),
});

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Paket seçimi yanlışdır." }, { status: 400 });
  const d = parsed.data;

  const partnerId = session.partnerId!;
  const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const plan = await prisma.plan.findUnique({ where: { code: d.planCode } });
  if (!plan) return NextResponse.json({ error: "Paket tapılmadı." }, { status: 404 });

  const now = new Date();
  const endAt = d.period === "yearly" ? new Date(now.getTime() + 365 * 86400000) : new Date(now.getTime() + 30 * 86400000);
  const amount = d.period === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

  // Köhnə aktiv abunəliyi bitir (yeni paketə keçid)
  await prisma.subscription.updateMany({
    where: { partnerId, status: "ACTIVE" },
    data: { status: "EXPIRED" },
  });

  const subscription = await prisma.subscription.create({
    data: { partnerId, planId: plan.id, status: "ACTIVE", startAt: now, endAt, amountAzn: amount },
  });

  const receiptNo = `QSL-RC-${randomBytes(4).toString("hex").toUpperCase()}`;
  const payment = await prisma.payment.create({
    data: { subscriptionId: subscription.id, amountAzn: amount, method: d.method, receiptNo },
  });

  // Dayandırılmış partnyor yenidən aktivləşir (abunəlik yeniləndi)
  if (partner.status === "SUSPENDED") {
    await prisma.partner.update({ where: { id: partnerId }, data: { status: "ACTIVE" } });
  }

  const owner = partner.ownerUserId ? await prisma.user.findUnique({ where: { id: partner.ownerUserId } }) : null;

  await sendSubscriptionEmail({
    email: owner?.email ?? session.email,
    planName: plan.name,
    amountAzn: amount,
    receiptNo,
    endAt,
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "SUBSCRIPTION_UPGRADED",
    entityType: "subscription",
    entityId: subscription.id,
    metadata: { plan: plan.code, period: d.period, amount, method: d.method },
  });

  return NextResponse.json({
    ok: true,
    planName: plan.name,
    endAt: endAt.toISOString(),
    receipt: { receiptNo, amountAzn: amount, method: d.method },
    message: `"${plan.name}" paketi aktivdir — ödəniş qəbul edildi.`,
  });
}
