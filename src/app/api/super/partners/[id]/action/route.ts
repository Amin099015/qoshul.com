// POST /api/super/partners/[id]/action — Super Admin manual idarəetmə:
// confirm (+30 gün / çeki təsdiqlə), reminder, block, unblock.
// Bütün əməliyyatlar audit_logs-a yazılır.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sendPaymentConfirmedEmail, sendRenewalReminderEmail } from "@/lib/email";
import { randomBytes } from "crypto";

const DAY_MS = 86400000;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");
  if (!["confirm", "reminder", "block", "unblock"].includes(action)) {
    return NextResponse.json({ error: "Naməlum əməliyyat." }, { status: 400 });
  }

  const partner = await prisma.partner.findUnique({ where: { id }, include: { owner: true } });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  if (action === "block" || action === "unblock") {
    const next = action === "block" ? "SUSPENDED" : "ACTIVE";
    if (partner.status === next) {
      return NextResponse.json({ error: "Partnyor onsuz da bu statusdadir." }, { status: 409 });
    }
    await prisma.partner.update({ where: { id }, data: { status: next } });
    await audit({
      actorId: session.uid,
      actorEmail: session.email,
      action: action === "block" ? "PARTNER_BLOCKED" : "PARTNER_UNBLOCKED",
      entityType: "partner",
      entityId: id,
      metadata: { name: partner.name, status: next },
    });
    return NextResponse.json({ ok: true, status: next, message: action === "block" ? "Panel bloklandı." : "Panel yenidən açıldı." });
  }

  if (action === "reminder") {
    const sub = await prisma.subscription.findFirst({
      where: { partnerId: id, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { endAt: "desc" },
    });
    if (!sub) return NextResponse.json({ error: "Aktiv abunəlik yoxdur — xatırlatma göndərilə bilmədi." }, { status: 404 });
    const daysLeft = Math.ceil((sub.endAt.getTime() - Date.now()) / DAY_MS);
    const email = partner.owner?.email;
    if (!email) return NextResponse.json({ error: "Partnyorun e-poçtu tapılmadı." }, { status: 404 });
    await sendRenewalReminderEmail({ email, planName: sub.plan.name, amountAzn: sub.amountAzn, daysLeft, endAt: sub.endAt });
    await audit({
      actorId: session.uid,
      actorEmail: session.email,
      action: "REMINDER_SENT",
      entityType: "subscription",
      entityId: sub.id,
      metadata: { partnerId: id, plan: sub.plan.code, daysLeft },
    });
    return NextResponse.json({ ok: true, message: `Yeniləmə e-poçtu ${email} ünvanına göndərildi.` });
  }

  // action === "confirm"
  const pending = await prisma.payment.findFirst({
    where: { status: "PENDING", subscription: { partnerId: id } },
    include: { subscription: { include: { plan: true } } },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  if (pending) {
    // Tələb: active_until = çeki təsdiq tarixi + 30 gün
    const endAt = new Date(now.getTime() + 30 * DAY_MS);

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: pending.id },
        data: { status: "CONFIRMED", confirmedAt: now, paidAt: now },
      }),
      prisma.subscription.updateMany({
        where: { partnerId: id, status: "ACTIVE" },
        data: { status: "EXPIRED" },
      }),
      prisma.subscription.update({
        where: { id: pending.subscriptionId },
        data: { status: "ACTIVE", startAt: now, endAt, reminder5SentAt: null, reminderExpiredSentAt: null },
      }),
    ]);
    if (partner.status === "SUSPENDED") {
      await prisma.partner.update({ where: { id }, data: { status: "ACTIVE" } });
    }
    if (partner.owner?.email) {
      await sendPaymentConfirmedEmail({
        email: partner.owner.email,
        planName: pending.subscription.plan.name,
        amountAzn: pending.amountAzn,
        receiptNo: pending.receiptNo,
        endAt,
      });
    }
    await audit({
      actorId: session.uid,
      actorEmail: session.email,
      action: "PAYMENT_CONFIRMED",
      entityType: "payment",
      entityId: pending.id,
      metadata: { partnerId: id, plan: pending.subscription.plan.code, amount: pending.amountAzn, endAt: endAt.toISOString() },
    });
    return NextResponse.json({ ok: true, mode: "pending", endAt: endAt.toISOString(), planName: pending.subscription.plan.name });
  }

  // Gözləyən çek yoxdursa — cari aktivləşdirməni +30 gün uzat
  const active = await prisma.subscription.findFirst({
    where: { partnerId: id, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { endAt: "desc" },
  });
  const lastSub = active ?? (await prisma.subscription.findFirst({
    where: { partnerId: id },
    include: { plan: true },
    orderBy: { createdAt: "desc" },
  }));
  const plan = lastSub?.plan ?? (await prisma.plan.findFirst({
    where: { code: partner.type === "VENUE" ? "VENUE_PRO" : "TOUR_PRO" },
  }));
  if (!plan) return NextResponse.json({ error: "Paket tapılmadı." }, { status: 404 });

  const base = active && active.endAt > now ? active.endAt : now;
  const endAt = new Date(base.getTime() + 30 * DAY_MS);
  const receiptNo = `QSL-EXT-${randomBytes(4).toString("hex").toUpperCase()}`;

  if (active) {
    await prisma.subscription.update({
      where: { id: active.id },
      data: { status: "ACTIVE", endAt, reminder5SentAt: null, reminderExpiredSentAt: null },
    });
    await prisma.payment.create({
      data: { subscriptionId: active.id, amountAzn: plan.monthlyPrice, method: "TRANSFER", receiptNo, status: "CONFIRMED", paidAt: now, confirmedAt: now, note: "Super Admin +30 gün" },
    });
  } else {
    const sub = await prisma.subscription.create({
      data: { partnerId: id, planId: plan.id, status: "ACTIVE", startAt: now, endAt, amountAzn: plan.monthlyPrice, reminder5SentAt: null, reminderExpiredSentAt: null },
    });
    await prisma.payment.create({
      data: { subscriptionId: sub.id, amountAzn: plan.monthlyPrice, method: "TRANSFER", receiptNo, status: "CONFIRMED", paidAt: now, confirmedAt: now, note: "Super Admin +30 gün" },
    });
  }
  if (partner.status === "SUSPENDED") {
    await prisma.partner.update({ where: { id }, data: { status: "ACTIVE" } });
  }
  if (partner.owner?.email) {
    await sendPaymentConfirmedEmail({
      email: partner.owner.email,
      planName: plan.name,
      amountAzn: plan.monthlyPrice,
      receiptNo,
      endAt,
    });
  }
  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "SUBSCRIPTION_EXTENDED_MANUAL",
    entityType: "subscription",
    entityId: active?.id,
    metadata: { partnerId: id, plan: plan.code, endAt: endAt.toISOString(), receiptNo },
  });
  return NextResponse.json({ ok: true, mode: "extend", endAt: endAt.toISOString(), planName: plan.name });
}
