// GET/PATCH /api/super/plans — Paket idarəetməsi (Bölmə 8.6): qiymətlər və limitlər kod dəyişmədən
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function GET() {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoşul komandası üçün." }, { status: 403 });
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json(plans.map((p) => ({
    id: p.id, code: p.code, name: p.name, audience: p.audience,
    monthlyPrice: p.monthlyPrice, yearlyPrice: p.yearlyPrice,
    popular: p.popular, features: JSON.parse(p.featuresJson || "{}").features ?? [],
  })));
}

export async function PATCH(req: Request) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoşul komandası üçün." }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body?.code) return NextResponse.json({ error: "Paket kodu tələb olunur." }, { status: 400 });

  const { code, monthlyPrice, yearlyPrice, popular } = body as {
    code: string; monthlyPrice?: number; yearlyPrice?: number; popular?: boolean;
  };

  const plan = await prisma.plan.findUnique({ where: { code } });
  if (!plan) return NextResponse.json({ error: "Paket tapılmadı." }, { status: 404 });

  await prisma.plan.update({
    where: { code },
    data: {
      ...(typeof monthlyPrice === "number" && monthlyPrice >= 0 ? { monthlyPrice } : {}),
      ...(typeof yearlyPrice === "number" && yearlyPrice >= 0 ? { yearlyPrice } : {}),
      ...(typeof popular === "boolean" ? { popular } : {}),
    },
  });

  await audit({
    actorId: session.uid,
    actorEmail: session.email,
    action: "PLAN_UPDATED",
    entityType: "plan",
    entityId: plan.id,
    metadata: { code, monthlyPrice, yearlyPrice, popular },
  });

  return NextResponse.json({ ok: true });
}
