// GET /api/partner/tours — öz turlarının siyahısı | POST — yeni tur yarat (Bölmə 7.2)
// Tur yaradılan kimi bus layout seçilibsə oturacaq ehtiyatı avtomatik qurulur.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { initSeatInventory, sweepExpiredHolds } from "@/lib/seats";
import { audit } from "@/lib/audit";

const timelineItem = z.object({
  title: z.string().min(1),
  time: z.string().optional(),
  description: z.string().optional(),
});

const createSchema = z.object({
  title: z.string().trim().min(3, "Turun adı ən azı 3 simvol olmalıdır").max(120),
  category: z.string().min(1, "Kateqoriya seçin"),
  city: z.string().min(1, "Şəhər seçin"),
  description: z.string().max(2000).optional(),
  priceAzn: z.number().positive("Adam başı qiymət müsbət olmalıdır"),
  startDatetime: z.string().min(1, "Başlama tarixi/saatı seçin"),
  endDatetime: z.string().min(1, "Bitmə tarixi/saatı seçin"),
  startAddress: z.string().trim().min(3, "Toplanış nöqtəsi ünvanı yazın"),
  destination: z.string().trim().max(120, "Təyinat yeri adı ən çox 120 simvol ola bilər").optional(),
  startLat: z.number().optional(),
  startLng: z.number().optional(),
  timeline: z.array(timelineItem).max(12).default([]),
  busLayoutId: z.string().optional(),
  coverUrl: z.string().optional(),
  included: z.string().optional(),
  excluded: z.string().optional(),
  publish: z.boolean().default(true),
});

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  await sweepExpiredHolds();
  const [tours, busLayouts] = await Promise.all([
    prisma.tour.findMany({
      where: { partnerId: session.partnerId! },
      orderBy: { startDatetime: "asc" },
      include: {
        busLayout: { select: { name: true, totalSeats: true } },
        seats: { select: { status: true } },
      },
    }),
    prisma.busLayout.findMany({ orderBy: { totalSeats: "asc" }, select: { id: true, name: true, totalSeats: true } }),
  ]);

  return NextResponse.json(
    {
      tours: tours.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        city: t.city,
        priceAzn: t.priceAzn,
        startDatetime: t.startDatetime.toISOString(),
        endDatetime: t.endDatetime.toISOString(),
        status: t.status,
        coverUrl: t.coverUrl ?? null,
        startAddress: t.startAddress ?? null,
        destination: t.destination ?? null,
        timeline: JSON.parse(t.timelineJson || "[]") as { title: string; time?: string }[],
        busName: t.busLayout?.name ?? null,
        totalSeats: t.busLayout?.totalSeats ?? 0,
        availableSeats: t.seats.filter((s) => s.status === "AVAILABLE").length,
        bookedSeats: t.seats.filter((s) => s.status === "BOOKED").length,
        blockedSeats: t.seats.filter((s) => s.status === "BLOCKED_OFFLINE" || s.status === "HOLD").length,
      })),
      busLayouts,
    }
  );
}

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId! } });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });
  if (partner.status === "SUSPENDED") {
    return NextResponse.json({ error: "Partnyor dayandırılıb — yalnız Abunəlik bölməsi açıqdır." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Tur məlumatlarını yoxlayın." }, { status: 400 });
  }
  const d = parsed.data;

  if (new Date(d.endDatetime) <= new Date(d.startDatetime)) {
    return NextResponse.json({ error: "Bitmə vaxtı başlama vaxtından sonra olmalıdır." }, { status: 400 });
  }

  // Plan limit yoxlaması (Başlanğıc paket: max 5 aktiv elan)
  const sub = await prisma.subscription.findFirst({
    where: { partnerId: partner.id, status: "ACTIVE" },
    include: { plan: true },
  });
  if (sub) {
    const features = JSON.parse(sub.plan.featuresJson || "{}");
    const maxListings = features.maxActiveListings ?? Infinity;
    const activeCount = (await prisma.tour.count({ where: { partnerId: partner.id, status: "PUBLISHED" } })) +
      (await prisma.venue.count({ where: { partnerId: partner.id, isPublished: true } }));
    if (activeCount >= maxListings) {
      return NextResponse.json(
        { error: `"${sub.plan.name}" paketində ayda ${maxListings} aktiv elan limiti dolub. Paketi yüksəldin.` },
        { status: 402 }
      );
    }
  }

  const tour = await prisma.tour.create({
    data: {
      partnerId: partner.id,
      title: d.title,
      description: [d.description, d.included ? `Daxildir: ${d.included}` : "", d.excluded ? `Daxil deyil: ${d.excluded}` : ""].filter(Boolean).join("\n\n") || null,
      category: d.category,
      city: d.city,
      priceAzn: d.priceAzn,
      startDatetime: new Date(d.startDatetime),
      endDatetime: new Date(d.endDatetime),
      startLat: d.startLat,
      startLng: d.startLng,
      startAddress: d.startAddress,
      destination: d.destination || null,
      timelineJson: JSON.stringify(d.timeline),
      busLayoutId: d.busLayoutId || null,
      coverUrl: d.coverUrl || null,
      status: d.publish ? "PUBLISHED" : "DRAFT",
    },
  });

  // Oturacaq ehtiyatını avtomatik qur
  await initSeatInventory(tour.id, d.busLayoutId ?? null);

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "TOUR_CREATED",
    entityType: "tour",
    entityId: tour.id,
    metadata: { title: tour.title, published: tour.status === "PUBLISHED" },
  });

  return NextResponse.json({ ok: true, tourId: tour.id, status: tour.status }, { status: 201 });
}
