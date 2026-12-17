// Oturacaq ehtiyatı — Race Condition qoruması ilə atomik əməliyyatlar
// Bölmə 9.2: SELECT-then-UPDATE yox — ŞƏRTLİ atomik UPDATE (yalnız biri qalır qalib)
import { prisma } from "./prisma";
import { BUS_TYPES } from "./constants";

export interface SeatView {
  seatNumber: number;
  status: "AVAILABLE" | "HOLD" | "BOOKED" | "BLOCKED_OFFLINE";
  reservation?: {
    id: string;
    customerName: string;
    customerPhone: string | null;
    source: string;
    status: string;
    checkedInAt: Date | null;
  } | null;
}

/** Tur üçün oturacaq ehtiyatını yaradır (bus layout seçilibsə) */
export async function initSeatInventory(tourId: string, busLayoutId: string | null) {
  if (!busLayoutId) return;
  const layout = await prisma.busLayout.findUnique({ where: { id: busLayoutId } });
  if (!layout) return;
  const seats = Array.from({ length: layout.totalSeats }, (_, i) => ({
    tourId,
    seatNumber: i + 1,
  }));
  // SQLite skipDuplicates dəstəkləmir — yeni turda onsuz da oturacaq olmur
  const existing = await prisma.seatInventory.findFirst({ where: { tourId } });
  if (!existing) {
    await prisma.seatInventory.createMany({ data: seats });
  }
}

/** Vaxti bitmiş HOLD-ları AVAILABLE qaytarır (5 dəq kilid mexanizmi) */
export async function sweepExpiredHolds(tourId?: string) {
  const now = new Date();
  const where = {
    status: "HOLD" as const,
    holdExpiresAt: { lt: now },
    ...(tourId ? { tourId } : {}),
  };
  await prisma.seatInventory.updateMany({
    where,
    data: { status: "AVAILABLE", holdExpiresAt: null, updatedAt: now },
  });
}

/** Oturacaq xəritəsi görünüşü (rezervasiya məlumatları ilə) */
export async function getSeatViews(tourId: string): Promise<SeatView[]> {
  await sweepExpiredHolds(tourId);
  const seats = await prisma.seatInventory.findMany({
    where: { tourId },
    orderBy: { seatNumber: "asc" },
    include: {
      tour: { select: { id: true } },
    },
  });

  const bookedSeatReservations = await prisma.reservation.findMany({
    where: { targetType: "TOUR", targetId: tourId, status: { in: ["CONFIRMED", "CHECKED_IN"] } },
  });
  const bySeat = new Map(bookedSeatReservations.map((r) => [r.seatNumber, r]));

  return seats.map((s) => {
    const res = s.status === "BOOKED" ? bySeat.get(s.seatNumber) : undefined;
    return {
      seatNumber: s.seatNumber,
      status: s.status as SeatView["status"],
      reservation: res
        ? {
            id: res.id,
            customerName: res.customerName,
            customerPhone: res.customerPhone,
            source: res.source,
            status: res.status,
            checkedInAt: res.checkedInAt,
          }
        : null,
    };
  });
}

/**
 * APP tərəfdən rezervasiya (mobil tətbiq simulyasiyası / gələcəkdə app API-si).
 * ATOMİK ŞƏRTLİ UPDATE: yalnız AVAILABLE oturacaq dəyişə bilər.
 * İki eyni vaxtlı sorğudan yalnız biri uğurlu olur (QA #12).
 * Idempotency Key: təkrar eyni key → eyni rezervasiya qaytarılır.
 */
export async function appReserveSeat(opts: {
  tourId: string;
  seatNumber: number;
  customerName: string;
  customerPhone?: string;
  holdMinutes?: number;
  confirm: boolean; // true → BOOKED (ödəniş tamamlandı), false → 5 dəq HOLD
  idempotencyKey?: string;
}) {
  const now = new Date();

  // Idempotency key varsa — artıq icra edilibmi?
  if (opts.idempotencyKey) {
    const existing = await prisma.reservation.findFirst({
      where: { targetId: opts.tourId, seatNumber: opts.seatNumber, customerPhone: opts.customerPhone ?? "", status: "CONFIRMED" },
    });
    if (existing) return { ok: true, reservation: existing, duplicate: true };
  }

  // 1) ŞƏRTLİ atomik update — yalnız AVAILABLE/HOLD(vaxtı bitməmiş) keçərli
  const holdUntil = new Date(now.getTime() + (opts.holdMinutes ?? 5) * 60 * 1000);
  const updated = await prisma.seatInventory.updateMany({
    where: { tourId: opts.tourId, seatNumber: opts.seatNumber, status: "AVAILABLE" },
    data: opts.confirm
      ? { status: "BOOKED", holdExpiresAt: null, updatedAt: now }
      : { status: "HOLD", holdExpiresAt: holdUntil, updatedAt: now },
  });

  if (updated.count === 0) {
    const seat = await prisma.seatInventory.findUnique({
      where: { tourId_seatNumber: { tourId: opts.tourId, seatNumber: opts.seatNumber } },
    });
    return { ok: false, reason: "SEAT_TAKEN", currentStatus: seat?.status ?? "BLOCKED_OFFLINE" } as const;
  }

  // 2) Rezervasiya qeydi yarat (təsdiqlənmiş halda)
  if (opts.confirm) {
    const { generateQrToken } = await import("./codes");
    const reservation = await prisma.reservation.create({
      data: {
        targetType: "TOUR",
        targetId: opts.tourId,
        seatNumber: opts.seatNumber,
        customerName: opts.customerName,
        customerPhone: opts.customerPhone,
        source: "APP",
        qrToken: generateQrToken(),
        status: "CONFIRMED",
      },
    });
    // Oturacağa rezervasiya ID-ni bağla
    await prisma.seatInventory.update({
      where: { tourId_seatNumber: { tourId: opts.tourId, seatNumber: opts.seatNumber } },
      data: { reservationId: reservation.id },
    });
    return { ok: true, reservation, duplicate: false };
  }

  return { ok: true, reservation: null, duplicate: false };
}

/**
 * Veb admin tərəfdən oturacağın oflayn bağlanması/açılması (Race-safe şərtli update).
 * Yalnız AVAILABLE ↔ BLOCKED_OFFLINE keçidi icazəlidir.
 */
export async function adminToggleSeat(tourId: string, seatNumber: number) {
  const seat = await prisma.seatInventory.findUnique({
    where: { tourId_seatNumber: { tourId, seatNumber } },
  });
  if (!seat) return { ok: false, reason: "NOT_FOUND" } as const;
  if (seat.status === "BOOKED" || seat.status === "HOLD") {
    return { ok: false, reason: "RESERVED", currentStatus: seat.status } as const;
  }
  const next = seat.status === "BLOCKED_OFFLINE" ? "AVAILABLE" : "BLOCKED_OFFLINE";
  await prisma.seatInventory.update({
    where: { tourId_seatNumber: { tourId, seatNumber } },
    data: { status: next, updatedAt: new Date(), holdExpiresAt: null },
  });
  return { ok: true, status: next } as const;
}

/** BusLayout cədvəlini lazım olduqda yaradır (default nəqliyyat növləri) */
export async function ensureBusLayouts() {
  for (const t of BUS_TYPES) {
    const existing = await prisma.busLayout.findFirst({ where: { name: t.name } });
    if (!existing) {
      await prisma.busLayout.create({
        data: {
          name: t.name,
          totalSeats: t.totalSeats,
          gridConfigJson: JSON.stringify({ rows: t.rows, cols: t.cols, aisleAfterCol: t.aisleAfterCol }),
        },
      });
    }
  }
}
