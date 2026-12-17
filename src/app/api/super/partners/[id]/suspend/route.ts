// POST /api/super/partners/[id]/suspend — 'Dayandır (Suspend)' / 'Aktivləşdir' (Bölmə 8.5)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoşul komandası üçün." }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action: "suspend" | "activate" = body?.action === "activate" ? "activate" : "suspend";

  const partner = await prisma.partner.findUnique({ where: { id } });
  if (!partner) return NextResponse.json({ error: "Partnyor tapılmadı." }, { status: 404 });

  const next = action === "suspend" ? "SUSPENDED" : "ACTIVE";
  if (partner.status === next) {
    return NextResponse.json({ error: `Partnyor onsuz da bu statusdadir.` }, { status: 409 });
  }

  await prisma.partner.update({ where: { id }, data: { status: next } });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: action === "suspend" ? "PARTNER_SUSPENDED" : "PARTNER_ACTIVATED",
    entityType: "partner",
    entityId: id,
    metadata: { name: partner.name },
  });

  return NextResponse.json({ ok: true, status: next });
}
