// GET /api/public/pricing — Rust `GET /api/media/pricing` proxy.
// UI-lər qiymətləri buradan alır; fallback yalnız Rust servisində xəta olsa işləyir.
import { NextResponse } from "next/server";
import { getPricing } from "@/lib/pricing";

export async function GET() {
  const pricing = await getPricing();
  return NextResponse.json(pricing, { headers: { "Cache-Control": "public, max-age=60" } });
}
