// POST /api/partner/checkin/qr — QR Check-in (Bölmə 7.4)
// Tətbiq QR tokenini yoxlayıb statusu CHECKED_IN ('İştirak etdi / Gəldi') edir.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({
  qrToken: z.string().trim().min(8).max(64),
});

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "QR token daxil edin." }, { status: 400 });

  const partner = await prisma.partner.findUnique({
    where: { id: session.partnerId! },
    include: { tours: { select: { id: true, title: true } }, venues: { select: { id: true, name: true } } },
  });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const reservation = await prisma.reservation.findUnique({
    where: { qrToken: parsed.data.qrToken },
  });

  if (!reservation) {
    return NextResponse.json({ error: "QR token tanınmadı — bilet tapılmadı." }, { status: 404 });
  }

  // Yalnız ÖZ turlarına/məkanlarına aid biletləri oxuya bilər
  const ownIds = new Set([...partner.tours.map((t) => t.id), ...partner.venues.map((v) => v.id)]);
  if (!ownIds.has(reservation.targetId)) {
    return NextResponse.json({ error: "Bu bilet sizin biznesə aid deyil." }, { status: 403 });
  }

  if (reservation.status === "CANCELLED") {
    return NextResponse.json({ error: "Bu bilet ləğv edilib." }, { status: 409 });
  }

  if (reservation.status === "CHECKED_IN") {
    return NextResponse.json(
      { ok: true, already: true, message: "Bu bilet artıq oxudulub.", reservation: serialize(reservation) },
      { status: 200 }
    );
  }

  const updated = await prisma.reservation.update({
    where: { id: reservation.id },
    data: { status: "CHECKED_IN", checkedInAt: new Date() },
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "QR_CHECKED_IN",
    entityType: "reservation",
    entityId: reservation.id,
    metadata: { customer: reservation.customerName, seat: reservation.seatNumber },
  });

  return NextResponse.json({ ok: true, reservation: serialize(updated) });
}

function serialize(r: { id: string; customerName: string; customerPhone: string | null; seatNumber: number | null; status: string; checkedInAt: Date | null }) {
  return {
    id: r.id,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    seatNumber: r.seatNumber,
    status: r.status,
    checkedInAt: r.checkedInAt?.toISOString() ?? null,
  };
}
