// GET /api/public/deposit?targetId=... — vitrin kartı/modalı üçün depozit tələbi.
// Rust /api/media/public/profile?partnerId=... üzərindən oxunur:
//   * TOUR partnyorları — rezervasiya başına qlobal depozit;
//   * VENUE partnyorları — hər masa/kabinet üzrə FƏRDİ depozit siyahısı.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MEDIA_ORIGIN = process.env.MEDIA_PROXY_ORIGIN ?? "http://127.0.0.1:4000";

interface SpaceDeposit {
  label: string;
  kind: string;
  zone: string;
  depositEnabled: boolean;
  depositAmount: number;
  depositNote: string;
}

export async function GET(req: Request) {
  const targetId = new URL(req.url).searchParams.get("targetId");
  if (!targetId) return NextResponse.json({ deposit: null, spaces: [] });

  // tour, venue və ya partnyor id → partnyor id
  const tour = await prisma.tour.findUnique({ where: { id: targetId }, select: { partnerId: true } });
  const venue = tour ? null : await prisma.venue.findUnique({ where: { id: targetId }, select: { partnerId: true } });
  const partner = tour || venue ? null : await prisma.partner.findUnique({ where: { id: targetId }, select: { id: true } });
  const partnerId = tour?.partnerId ?? venue?.partnerId ?? partner?.id;
  if (!partnerId) return NextResponse.json({ deposit: null, spaces: [] });

  try {
    // type=VENUE: Rust-da boş plan üçün nümunə masa/kabinetlər yaradılır — demo tam işlək
    const isVenueTarget = !!venue;
    const res = await fetch(`${MEDIA_ORIGIN}/api/media/public/profile?partnerId=${encodeURIComponent(partnerId)}${isVenueTarget ? "&type=VENUE" : ""}`, { cache: "no-store" });
    if (!res.ok) return NextResponse.json({ deposit: null, spaces: [] });
    const data = (await res.json()) as {
      deposit?: { enabled: boolean; amount: number; per: string; note: string } | null;
      spaces?: SpaceDeposit[];
    };
    return NextResponse.json({
      deposit: data.deposit ?? null,
      spaces: data.spaces ?? [],
    });
  } catch {
    return NextResponse.json({ deposit: null, spaces: [] });
  }
}
