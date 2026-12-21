// /panel/ayarlar — Ayarlar (məkan məlumatları və şifrə; depozit ayarları burada deyil)
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SettingsPageClient } from "@/components/panel/SettingsPageClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Ayarlar — Qoshul" };

export default async function PanelAyarlarPage() {
  const session = await getSession();
  if (!session?.partnerId) redirect("/giris");
  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId } });
  if (!partner) redirect("/giris");
  return <SettingsPageClient partnerName={partner.name} partnerType={partner.type} />;
}
