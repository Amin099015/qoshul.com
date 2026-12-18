import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Panelə Giriş",
  description: "Təsdiq kodu ilə ilk aktivləşdirmə və ya mövcud partnyorlar üçün e-poçt/şifrə girişi.",
};

export default function GirisPage() {
  return (
    <PublicShell>
      <main className="mx-auto flex max-w-7xl items-start justify-center px-4 pt-14 pb-8 sm:px-6 lg:px-8">
        <LoginClient />
      </main>
    </PublicShell>
  );
}
