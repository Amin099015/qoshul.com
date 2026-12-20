// /super-admin — Qoshul Daxili Komandası paneli (Bölmə 8)
// Sərt server-side RBAC: yalnız SUPER_ADMIN rolu buraya daxil ola bilər (QA #14)
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SuperAdminClient } from "@/components/superadmin/SuperAdminClient";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await getSession();

  // İstifadəçi daxil olmayıbsa → giriş səhifəsinə
  if (!session) redirect("/giris");

  // Adi partnyor SUPER_ADMIN URL-ni manual yazarsa → öz panelinə yönləndirilir (403 məntiqi)
  if (session.role !== "SUPER_ADMIN") redirect("/panel");

  return <SuperAdminClient adminName={session.fullName} />;
}
