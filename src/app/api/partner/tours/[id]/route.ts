// GET /api/partner/tours/[id] — turun tam məlumatı | PATCH — yenilə / dərc et / ləğv et
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { initSeatInventory } from "@/lib/seats";
import { audit } from "@/lib/audit";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const { id } = await params;
  const tour = await prisma.tour.findFirst({
    where: { id, partnerId: session.partnerId! },
    include: { busLayout: true, seats: { orderBy: { seatNumber: "asc" } } },
  });
  if (!tour) return NextResponse.json({ error: "Tur tapılmadı." }, { status: 404 });

  return NextResponse.json({
    id: tour.id,
    title: tour.title,
    description: tour.description,
    category: tour.category,
    city: tour.city,
    priceAzn: tour.priceAzn,
    startDatetime: tour.startDatetime.toISOString(),
    endDatetime: tour.endDatetime.toISOString(),
    startAddress: tour.startAddress,
    startLat: tour.startLat,
    startLng: tour.startLng,
    timeline: tour.timelineJson ? JSON.parse(tour.timelineJson) : [],
    busLayoutId: tour.busLayoutId,
    busLayoutName: tour.busLayout?.name,
    coverUrl: tour.coverUrl,
    status: tour.status,
    gridConfig: tour.busLayout ? JSON.parse(tour.busLayout.gridConfigJson) : null,
    totalSeats: tour.busLayout?.totalSeats ?? 0,
    seats: tour.seats.map((s) => ({ seatNumber: s.seatNumber, status: s.status })),
  });
}

const patchSchema = z.object({
  action: z.enum(["update", "publish", "unpublish", "cancel"]),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().max(2000).optional(),
  category: z.string().optional(),
  city: z.string().optional(),
  priceAzn: z.number().positive().optional(),
  startDatetime: z.string().optional(),
  endDatetime: z.string().optional(),
  startAddress: z.string().optional(),
  timeline: z.array(z.object({ title: z.string(), time: z.string().optional(), description: z.string().optional() })).optional(),
  busLayoutId: z.string().nullable().optional(),
  coverUrl: z.string().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const { id } = await params;
  const tour = await prisma.tour.findFirst({ where: { id, partnerId: session.partnerId! } });
  if (!tour) return NextResponse.json({ error: "Tur tapılmadı." }, { status: 404 });

  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId! } });
  if (partner?.status === "SUSPENDED" && partner.status !== tour.status) {
    return NextResponse.json({ error: "Dayandırılmış partnyor redaktə edə bilməz." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Yeniləmə məlumatları yanlışdır." }, { status: 400 });
  const d = parsed.data;

  let status = tour.status;
  if (d.action === "publish") status = "PUBLISHED";
  if (d.action === "unpublish") status = "DRAFT";
  if (d.action === "cancel") status = "CANCELLED";

  const updated = await prisma.tour.update({
    where: { id },
    data: {
      ...(d.action === "update" ? {
        title: d.title ?? undefined,
        description: d.description ?? undefined,
        category: d.category ?? undefined,
        city: d.city ?? undefined,
        priceAzn: d.priceAzn ?? undefined,
        startDatetime: d.startDatetime ? new Date(d.startDatetime) : undefined,
        endDatetime: d.endDatetime ? new Date(d.endDatetime) : undefined,
        startAddress: d.startAddress ?? undefined,
        timelineJson: d.timeline ? JSON.stringify(d.timeline) : undefined,
        busLayoutId: d.busLayoutId === undefined ? undefined : d.busLayoutId,
        coverUrl: d.coverUrl === undefined ? undefined : d.coverUrl,
      } : {}),
      status,
    },
  });

  // Yeni bus layout seçilibsə oturacaqları qur
  if (d.busLayoutId && d.busLayoutId !== tour.busLayoutId) {
    await prisma.seatInventory.deleteMany({ where: { tourId: id, status: { in: ["AVAILABLE", "BLOCKED_OFFLINE"] } } });
    await initSeatInventory(id, d.busLayoutId);
  }

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: `TOUR_${d.action.toUpperCase()}`,
    entityType: "tour",
    entityId: id,
    metadata: { title: updated.title },
  });

  return NextResponse.json({ ok: true, status: updated.status });
}
