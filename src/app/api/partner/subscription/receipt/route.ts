// POST /api/partner/subscription/receipt — "Çek göndərdim" formu.
// Çek qeydi yazılır, Super Admin-ə e-poçt düşür; status PENDING qalır.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sendReceiptSubmittedEmail } from "@/lib/email";

const schema = z.object({
  paymentId: z.string().uuid().optional(),
  note: z.string().trim().max(500).optional().default("Çek göndərildi"),
});

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Qeyd yanlışdır." }, { status: 400 });

  const where = {
    status: "PENDING",
    subscription: { partnerId: session.partnerId! },
    ...(parsed.data.paymentId ? { id: parsed.data.paymentId } : {}),
  };
  const payment = await prisma.payment.findFirst({
    where,
    include: { subscription: { include: { plan: true, partner: { include: { owner: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) return NextResponse.json({ error: "Gözləyən ödəniş sorğusu tapılmadı." }, { status: 404 });

  const note = parsed.data.note.trim();
  await prisma.payment.update({
    where: { id: payment.id },
    data: { note: `${note}${payment.note ? ` | ${payment.note}` : ""}`.slice(0, 500) },
  });

  await sendReceiptSubmittedEmail({
    partnerName: payment.subscription.partner.name,
    planName: payment.subscription.plan.name,
    amountAzn: payment.amountAzn,
    note,
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "PAYMENT_RECEIPT_SUBMITTED",
    entityType: "payment",
    entityId: payment.id,
    metadata: { plan: payment.subscription.plan.code, amount: payment.amountAzn, note },
  });

  return NextResponse.json({
    ok: true,
    message: "Çek qeydi göndərildi — Super Admin təsdiqləyənə qədər status «Çek yoxlanılır» qalır.",
  });
}
