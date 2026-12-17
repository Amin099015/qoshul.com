// GET /api/health — Texniki sağlamlıq yoxlaması
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", service: "Qoşul B2B Platforması", db: "up" });
  } catch {
    return NextResponse.json({ status: "degraded", db: "down" }, { status: 500 });
  }
}
