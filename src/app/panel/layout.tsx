// Panel layout — Route Guard: yalnız təsdiqlənmiş partnyorlar buradadır.
// Partnyor yoxdursa → /giris; Super Admin partnyor deyilsə → öz panelinə.
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PanelShell } from "@/components/panel/PanelShell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/giris");

  if (session.role === "SUPER_ADMIN") {
    redirect("/super-admin");
  }

  if (!session.partnerId) redirect("/giris");

  const partner = await prisma.partner.findUnique({ where: { id: session.partnerId } });
  if (!partner) redirect("/giris");

  return (
    <PanelShell
      partner={{
        name: partner.name,
        type: partner.type as "VENUE" | "TOUR",
        status: partner.status,
      }}
      user={{ fullName: session.fullName, email: session.email }}
      suspended={partner.status === "SUSPENDED"}
    >
      {children}
    </PanelShell>
  );
}
