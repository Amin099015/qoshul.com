// GET /api/super/partners — Aktiv partnyor siyahısı (Bölmə 8.5)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";

export async function GET() {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoşul komandası üçün." }, { status: 403 });

  const partners = await prisma.partner.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      tours: { select: { id: true, status: true } },
      venues: { select: { id: true, isPublished: true } },
    },
  });

  const subs = await prisma.subscription.findMany({
    where: { partnerId: { in: partners.map((p) => p.id) }, status: "ACTIVE" },
    include: { plan: true },
  });
  const subByPartner = new Map(subs.map((s) => [s.partnerId, s]));

  return NextResponse.json(
    partners.map((p) => {
      const sub = subByPartner.get(p.id);
      const activeListings = p.tours.filter((t) => t.status === "PUBLISHED").length + p.venues.filter((v) => v.isPublished).length;
      return {
        id: p.id,
        name: p.name,
        type: p.type,
        status: p.status,
        verified: p.verifiedBadge,
        createdAt: p.createdAt.toISOString(),
        activeListings,
        plan: sub?.plan.name ?? "—",
        planEndsAt: sub?.endAt?.toISOString() ?? null,
      };
    })
  );
}
