// /panel — Əsas Ekran (Dashboard) — Bölmə 7.1
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/panel/DashboardClient";

export const dynamic = "force-dynamic";

export default async function PanelHome() {
  const session = await getSession();
  if (!session?.partnerId) redirect("/giris");

  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId } });
  if (!partner) redirect("/giris");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Bu günün xülasəsi</h1>
        <p className="mt-1 text-sm text-slate-500">{partner.name} — dəyişikliklər dərhal mobil tətbiqə yansıyır.</p>
      </div>
      <DashboardClient partnerType={partner.type as "VENUE" | "TOUR"} />
    </div>
  );
}
