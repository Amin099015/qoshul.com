// POST /api/super/applications/[id]/approve — 'Təsdiqlə və Kod Göndər' (Bölmə 8.3)
// QSL-XXXX-XX kodu yaradılır (SHA-256 hash bazada) + təsdiq e-poçtu göndərilir + audit yazılır.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { generateApprovalCode, hashCode } from "@/lib/codes";
import { sendApprovalEmail } from "@/lib/email";
import { audit } from "@/lib/audit";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  const { id } = await params;
  const app = await prisma.partnerApplication.findUnique({
    where: { id },
    include: { approvalCode: true },
  });
  if (!app) return NextResponse.json({ error: "Müraciət tapılmadı." }, { status: 404 });
  if (app.status === "APPROVED") {
    return NextResponse.json({ error: "Bu müraciət artıq təsdiqlənib." }, { status: 409 });
  }
  if (app.status === "REJECTED") {
    return NextResponse.json({ error: "Rədd edilmiş müraciəti təsdiqləmək olmaz." }, { status: 409 });
  }

  // Yeni unikal kod (toqquşma olana qədər)
  let code = generateApprovalCode();
  while (true) {
    const clash = await prisma.approvalCode.findFirst({ where: { codeHash: hashCode(code) } });
    if (!clash) break;
    code = generateApprovalCode();
  }

  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000); // 72 saat

  await prisma.$transaction([
    prisma.partnerApplication.update({
      where: { id },
      data: { status: "APPROVED", reviewedBy: session.email, reviewedAt: new Date() },
    }),
    ...(app.approvalCode
      ? [
          prisma.approvalCode.update({
            where: { id: app.approvalCode.id },
            data: { codeHash: hashCode(code), expiresAt, boundEmail: app.email, usedAt: null, createdBy: session.email },
          }),
        ]
      : [
          prisma.approvalCode.create({
            data: {
              applicationId: app.id,
              boundEmail: app.email,
              codeHash: hashCode(code),
              expiresAt,
              createdBy: session.email,
            },
          }),
        ]),
  ]);

  // Təsdiq e-poçtu (Bölmə 6.3 şablonu)
  await sendApprovalEmail({
    businessName: app.businessName,
    email: app.email,
    code,
    loginUrl: "/giris",
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "APPLICATION_APPROVED",
    entityType: "partner_application",
    entityId: app.id,
    metadata: { appNumber: app.appNumber, code: `${code.slice(0, 4)}-****` }, // kodun özü jurnalda gizli qalır
  });

  // Kodu Super Adminə göstər (kopyalamaq üçün) — bazada yalnız hash saxlanılır
  return NextResponse.json({
    ok: true,
    code,
    message: `Təsdiq kodu yaradıldı və ${app.email} ünvanına göndərildi.`,
  });
}
