// /panel/isciler — İşçilər (komanda idarəetməsi)
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { StaffClient } from "@/components/panel/StaffClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "İşçilər — Qoshul" };

export default async function PanelIscilerPage() {
  const session = await getSession();
  if (!session?.partnerId) redirect("/giris");
  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId } });
  if (!partner) redirect("/giris");
  return <StaffClient partnerName={partner.name} />;
}
