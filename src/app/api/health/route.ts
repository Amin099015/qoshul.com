// GET /api/health — Texniki sağlamlıq yoxlaması (tam deqnoztika)
import { NextResponse } from "next/server";

export async function GET() {
  const info: Record<string, unknown> = {
    service: "Qoshul B2B Platforması",
    node: process.version,
    dbUrl: process.env.QOSUL_DB_URL ?? null,
    dataDir: process.env.DATA_DIR ?? null,
  };
  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ...info, status: "ok", db: "up" });
  } catch (e) {
    return NextResponse.json(
      { ...info, status: "degraded", db: "down", error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) },
      { status: 200 },
    );
  }
}
