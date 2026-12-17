// POST /api/app/reserve — Mobil tətbiq tərəfindən oturacaq rezervasiyası (simulyasiya API-si).
// Veb ↔ App vahid baza: app də məhz bu ehtiyat cədvəlinə yazır.
// ATOMİK ŞƏRTLİ UPDATE — iki eyni vaxtlı sorğudan yalnız biri uğurludur (Bölmə 9.2).
// İdempotency Key: təkrar sorğu eyni rezervasiyanı qaytarır, ikinci yaratmır.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { appReserveSeat, sweepExpiredHolds } from "@/lib/seats";

const schema = z.object({
  tourId: z.string().uuid(),
  seatNumber: z.number().int().positive(),
  customerName: z.string().trim().min(2).max(60),
  customerPhone: z.string().trim().optional(),
  holdMinutes: z.number().int().min(1).max(15).optional(),
  confirm: z.boolean().default(true),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Rezervasiya məlumatları natamamdır." }, { status: 400 });
  }

  await sweepExpiredHolds(parsed.data.tourId);

  // Tur yoxlaması
  const tour = await prisma.tour.findUnique({ where: { id: parsed.data.tourId } });
  if (!tour || tour.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Tur tapılmadı və ya dərc edilməyib." }, { status: 404 });
  }

  const result = await appReserveSeat({
    tourId: parsed.data.tourId,
    seatNumber: parsed.data.seatNumber,
    customerName: parsed.data.customerName,
    customerPhone: parsed.data.customerPhone,
    holdMinutes: parsed.data.holdMinutes,
    confirm: parsed.data.confirm,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.reason === "SEAT_TAKEN" ? "Bu oturacaq artıq tutulub." : "Oturacaq statusu dəyişə bilməz.",
        reason: result.reason,
        currentStatus: (result as { currentStatus?: string }).currentStatus,
      },
      { status: 409 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      seatNumber: parsed.data.seatNumber,
      holdMinutes: parsed.data.confirm ? undefined : parsed.data.holdMinutes ?? 5,
      reservation: result.reservation
        ? {
            id: result.reservation.id,
            qrToken: result.reservation.qrToken,
            customerName: result.reservation.customerName,
            status: result.reservation.status,
          }
        : null,
      duplicate: result.duplicate,
    },
    { status: result.duplicate ? 200 : 201 }
  );
}
