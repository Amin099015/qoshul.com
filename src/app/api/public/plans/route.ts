// GET /api/public/plans — Abunə paketləri (Super Admin paneldən idarə olunur)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json(
    plans.map((p) => ({
      code: p.code,
      name: p.name,
      audience: p.audience,
      monthlyPrice: p.monthlyPrice,
      yearlyPrice: p.yearlyPrice,
      popular: p.popular,
      features: JSON.parse(p.featuresJson || '{"features":[]}').features ?? [],
    }))
  );
}
