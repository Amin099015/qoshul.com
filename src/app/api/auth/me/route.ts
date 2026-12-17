// GET /api/auth/me — Cari sessiya məlumatı
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ authed: false }, { status: 401 });
  return NextResponse.json({ authed: true, ...s });
}
