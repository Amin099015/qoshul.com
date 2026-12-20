// GET /api/public/deposit?targetId=... — vitrin kartı/modalı üçün depozit tələbi.
// Partnyorun sabit check-in tokeni (Rust) üzərindən axtarılır: /api/media/deposit?token=...
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MEDIA_ORIGIN = process.env.MEDIA_PROXY_ORIGIN ?? "http://127.0.0.1:4000";

export async function GET(req: Request) {
  const targetId = new URL(req.url).searchParams.get("targetId");
  if (!targetId) return NextResponse.json({ deposit: null });

  // tour və ya venue id → partnyorun sabit tokenini tap (token deterministikdir:
  // HMAC(partnerId) — Rust-da eyni düsturla hesablayırıq)
  const tour = await prisma.tour.findUnique({ where: { id: targetId }, select: { partnerId: true } });
  const venue = tour ? null : await prisma.venue.findUnique({ where: { id: targetId }, select: { partnerId: true } });
  const partnerId = tour?.partnerId ?? venue?.partnerId;
  if (!partnerId) return NextResponse.json({ deposit: null });

  // Deterministik token (Rust `checkin_token_for` ilə eyni): HMAC-SHA256("qosul:checkin:"+partnerId)
  const { createHmac } = await import("crypto");
  const secret = process.env.QOSUL_CHECKIN_SECRET ?? "qosul-checkin-v1";
  const token = createHmac("sha256", secret).update(`qosul:checkin:${partnerId}`).digest("hex").slice(0, 32);

  try {
    const res = await fetch(`${MEDIA_ORIGIN}/api/media/deposit?token=${token}`, { cache: "no-store" });
    if (!res.ok) return NextResponse.json({ deposit: null });
    const data = (await res.json()) as { deposit?: { enabled: boolean; amount: number; per: string; note: string } | null };
    return NextResponse.json({ deposit: data.deposit ?? null });
  } catch {
    return NextResponse.json({ deposit: null });
  }
}
