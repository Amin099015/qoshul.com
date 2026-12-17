// GET/POST/DELETE /api/partner/staff — İşçi (Staff) idarəetməsi (Bölmə 7: Tənzimləmələr)
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePartner } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function GET() {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const staff = await prisma.partnerStaff.findMany({
    where: { partnerId: session.partnerId! },
    orderBy: { invitedAt: "desc" },
  });
  return NextResponse.json(
    staff.map((s) => ({
      id: s.id,
      email: s.email,
      role: s.role,
      isActive: s.isActive,
      invitedAt: s.invitedAt.toISOString(),
    }))
  );
}

const postSchema = z.object({
  email: z.string().email("Düzgün e-poçt daxil edin"),
  role: z.enum(["MANAGER", "CHECKIN_STAFF"]),
});

export async function POST(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "İşçi məlumatları yanlışdır." }, { status: 400 });

  const partnerId = session.partnerId!;
  const email = parsed.data.email.toLowerCase();

  // Plan limiti: maxStaff
  const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
  const sub = await prisma.subscription.findFirst({ where: { partnerId, status: "ACTIVE" }, include: { plan: true } });
  const maxStaff = sub ? JSON.parse(sub.plan.featuresJson || "{}").maxStaff ?? 3 : 3;
  const activeStaff = await prisma.partnerStaff.count({ where: { partnerId, isActive: true } });
  if (activeStaff >= maxStaff) {
    return NextResponse.json({ error: `"${sub?.plan.name}" paketində ${maxStaff} işçi limiti dolub.` }, { status: 402 });
  }

  const exists = await prisma.partnerStaff.findUnique({ where: { partnerId_email: { partnerId, email } } });
  if (exists) return NextResponse.json({ error: "Bu e-poçt artıq işçi kimi əlavə edilib." }, { status: 409 });

  const staff = await prisma.partnerStaff.create({
    data: { partnerId, email, role: parsed.data.role },
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "STAFF_INVITED",
    entityType: "partner_staff",
    entityId: staff.id,
    metadata: { email, role: parsed.data.role },
  });

  return NextResponse.json({ ok: true, message: `Dəvət ${email} ünvanına göndərildi.` }, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await requirePartner();
  if (!session) return NextResponse.json({ error: "Partnyor girişi tələb olunur." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "İşçi ID tələb olunur." }, { status: 400 });

  const staff = await prisma.partnerStaff.findFirst({ where: { id, partnerId: session.partnerId! } });
  if (!staff) return NextResponse.json({ error: "İşçi tapılmadı." }, { status: 404 });

  await prisma.partnerStaff.delete({ where: { id } });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "STAFF_REMOVED",
    entityType: "partner_staff",
    entityId: id,
    metadata: { email: staff.email },
  });

  return NextResponse.json({ ok: true });
}
