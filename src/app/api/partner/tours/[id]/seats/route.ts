// GET /api/partner/tours/[id]/seats — oturacaq xəritəsi görünüşü
// PATCH /api/partner/tours/[id]/seats — oturacağın oflayn bağlanması/açılması (Bölmə 7.2)
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { getSeatViews, adminToggleSeat, sweepExpiredHolds } from "@/lib/seats";
import { audit } from "@/lib/audit";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const { id } = await params;
  const tour = await prisma.tour.findFirst({
    where: { id, partnerId: session.partnerId! },
    include: { busLayout: true },
  });
  if (!tour) return NextResponse.json({ error: "Tur tapılmadı." }, { status: 404 });

  const seats = await getSeatViews(id);

  return NextResponse.json({
    tour: { id: tour.id, title: tour.title, status: tour.status, busLayoutName: tour.busLayout?.name ?? null },
    gridConfig: tour.busLayout ? JSON.parse(tour.busLayout.gridConfigJson) : null,
    seats,
  });
}

const patchSchema = z.object({
  seatNumber: z.number().int().positive(),
  // 'toggle-offline' → bağla/aç; status sorğusu üçün istifadə olunmur
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const { id } = await params;
  const tour = await prisma.tour.findFirst({ where: { id, partnerId: session.partnerId! } });
  if (!tour) return NextResponse.json({ error: "Tur tapılmadı." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Oturacaq nömrəsi tələb olunur." }, { status: 400 });

  await sweepExpiredHolds(id);
  const result = await adminToggleSeat(id, parsed.data.seatNumber);

  if (!result.ok) {
    const msgs: Record<string, string> = {
      NOT_FOUND: "Oturacaq tapılmadı.",
      RESERVED: "Bu oturacaq rezerv edilib — oflayn bağlamaq olmaz.",
    };
    return NextResponse.json({ error: msgs[result.reason] ?? "Əməliyyat mümkün deyil." }, { status: 409 });
  }

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: result.status === "BLOCKED_OFFLINE" ? "SEAT_BLOCKED_OFFLINE" : "SEAT_UNBLOCKED",
    entityType: "seat_inventory",
    entityId: `${id}#${parsed.data.seatNumber}`,
    metadata: { tourTitle: tour.title },
  });

  return NextResponse.json({ ok: true, seatNumber: parsed.data.seatNumber, status: result.status });
}
