// /panel/tenzimlemeler — Şirkət Profili & İşçilər
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SettingsClient } from "@/components/panel/SettingsClient";

export const dynamic = "force-dynamic";

export default async function PanelTenzimlemelerPage() {
  const session = await getSession();
  if (!session?.partnerId) redirect("/giris");
  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId } });
  if (!partner) redirect("/giris");

  return <SettingsClient partnerName={partner.name} partnerType={partner.type} />;
}
