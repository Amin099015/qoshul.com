// GET /api/super/audit — Audit jurnalı (Bölmə 8.7): kim, nə vaxt, nə etdi
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get("limit") || "100", 10), 500);

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json(
    logs.map((l) => ({
      id: l.id,
      actorEmail: l.actorEmail,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      metadata: l.metadataJson ? JSON.parse(l.metadataJson) : null,
      createdAt: l.createdAt.toISOString(),
    }))
  );
}
