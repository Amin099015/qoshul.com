// GET /api/super/partners — Super Admin partnyor siyahısı.
// Manual ödəniş: pending çek, 30 günlük bitmə, blok vəziyyəti.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { runDueReminders } from "@/lib/reminders";

const DAY_MS = 86400000;

export async function GET() {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  await runDueReminders();

  const partners = await prisma.partner.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { email: true } },
      tours: { select: { id: true, status: true } },
      venues: { select: { id: true, isPublished: true } },
    },
  });

  const subs = await prisma.subscription.findMany({
    where: { partnerId: { in: partners.map((p) => p.id) }, status: "ACTIVE" },
    include: { plan: true },
  });
  const subByPartner = new Map(subs.map((s) => [s.partnerId, s]));

  const pendingPayments = await prisma.payment.findMany({
    where: { status: "PENDING", subscription: { partnerId: { in: partners.map((p) => p.id) } } },
    include: { subscription: { include: { plan: true } } },
    orderBy: { createdAt: "desc" },
  });
  const pendingByPartner = new Map<string, (typeof pendingPayments)[number]>();
  for (const p of pendingPayments) {
    const pid = p.subscription.partnerId;
    if (!pendingByPartner.has(pid)) pendingByPartner.set(pid, p);
  }

  return NextResponse.json(
    partners.map((p) => {
      const sub = subByPartner.get(p.id);
      const pending = pendingByPartner.get(p.id);
      const activeListings = p.tours.filter((t) => t.status === "PUBLISHED").length + p.venues.filter((v) => v.isPublished).length;
      const daysLeft = sub ? Math.max(0, Math.ceil((sub.endAt.getTime() - Date.now()) / DAY_MS)) : null;
      return {
        id: p.id,
        name: p.name,
        type: p.type,
        status: p.status,
        verified: p.verifiedBadge,
        createdAt: p.createdAt.toISOString(),
        activeListings,
        ownerEmail: p.owner?.email ?? null,
        plan: sub?.plan.name ?? "—",
        planCode: sub?.plan.code ?? null,
        planPerLead: sub?.plan.perLeadQapik ?? null,
        planEndsAt: sub?.endAt?.toISOString() ?? null,
        daysLeft,
        pendingPlan: pending?.subscription.plan.name ?? null,
        pendingAmount: pending?.amountAzn ?? null,
        pendingReceipt: pending?.receiptNo ?? null,
        pendingPaymentId: pending?.id ?? null,
      };
    })
  );
}
