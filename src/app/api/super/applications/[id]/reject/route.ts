// POST /api/super/applications/[id]/reject — 'Rədd Et' (Bölmə 8.4)
// Rədd səbəbi qeyd olunur + nəzakətli imtina e-poçtu + audit.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { sendRejectionEmail } from "@/lib/email";
import { audit } from "@/lib/audit";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason: string = (body?.reason ?? "").toString().trim().slice(0, 500) || undefined;

  const app = await prisma.partnerApplication.findUnique({ where: { id } });
  if (!app) return NextResponse.json({ error: "Müraciət tapılmadı." }, { status: 404 });
  if (app.status !== "PENDING") {
    return NextResponse.json({ error: "Yalnız gözləyən müraciəti rədd etmək olar." }, { status: 409 });
  }

  await prisma.partnerApplication.update({
    where: { id },
    data: { status: "REJECTED", rejectReason: reason, reviewedBy: session.email, reviewedAt: new Date() },
  });

  await sendRejectionEmail({ businessName: app.businessName, email: app.email, reason });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "APPLICATION_REJECTED",
    entityType: "partner_application",
    entityId: app.id,
    metadata: { appNumber: app.appNumber, reason },
  });

  return NextResponse.json({ ok: true, message: "Müraciət rədd edildi və e-poçt göndərildi." });
}
