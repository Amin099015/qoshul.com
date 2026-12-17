// GET /api/partner/reservations — Rezervasiya siyahısı (Bölmə 7.4)
// Filtrlər: status, mənbə, tarix aralığı, axtarış
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { sweepExpiredHolds } from "@/lib/seats";

export async function GET(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  await sweepExpiredHolds();

  const partner = await prisma.partner.findUnique({
    where: { id: session.partnerId! },
    include: { tours: { select: { id: true, title: true } }, venues: { select: { id: true, name: true } } },
  });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const source = searchParams.get("source");
  const q = searchParams.get("q")?.toLowerCase();

  const tourIds = partner.tours.map((t) => t.id);
  const venueIds = partner.venues.map((v) => v.id);
  const targetType = partner.type === "TOUR" ? "TOUR" : "VENUE";
  const targetIds = targetType === "TOUR" ? tourIds : venueIds;
  const titleById = new Map<string, string>([
    ...partner.tours.map((t): [string, string] => [t.id, t.title]),
    ...partner.venues.map((v): [string, string] => [v.id, v.name]),
  ]);

  const reservations = await prisma.reservation.findMany({
    where: {
      targetType,
      targetId: { in: targetIds },
      ...(status ? { status } : {}),
      ...(source ? { source } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  const filtered = q
    ? reservations.filter((r) => r.customerName.toLowerCase().includes(q) || (r.customerPhone ?? "").includes(q))
    : reservations;

  return NextResponse.json(
    filtered.map((r) => ({
      id: r.id,
      targetTitle: titleById.get(r.targetId) ?? "—",
      seatNumber: r.seatNumber,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      source: r.source,
      status: r.status,
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
      qrToken: r.qrToken,
      createdAt: r.createdAt.toISOString(),
    }))
  );
}
