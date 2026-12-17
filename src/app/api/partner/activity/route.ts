// GET /api/partner/activity — Canlı Fəaliyyət Lenti (son 10 əməliyyat, real vaxt yeniləmə üçün)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const partner = await prisma.partner.findUnique({
    where: { id: session.partnerId! },
    include: { tours: { select: { id: true, title: true } }, venues: { select: { id: true, name: true } } },
  });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const targetIds = [...partner.tours.map((t) => t.id), ...partner.venues.map((v) => v.id)];
  const titleById = new Map<string, string>([
    ...partner.tours.map((t): [string, string] => [t.id, t.title]),
    ...partner.venues.map((v): [string, string] => [v.id, v.name]),
  ]);

  const reservations = await prisma.reservation.findMany({
    where: { targetId: { in: targetIds } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json(
    reservations.map((r) => ({
      id: r.id,
      text: `${r.customerName} — ${titleById.get(r.targetId) ?? ""}${r.seatNumber ? ` — Oturacaq #${r.seatNumber} rezerv edildi` : " — rezervasiya"}`,
      source: r.source,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
    { headers: { "Cache-Control": "no-store" } }
  );
}
