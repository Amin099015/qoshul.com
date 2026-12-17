import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Kodla Giriş",
  description: "Təsdiq kodu ilə ilk aktivləşdirmə və ya mövcud partnyorlar üçün e-poçt/şifrə girişi.",
};

export default function GirisPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <LoginClient />
      </main>
      <PublicFooter />
    </div>
  );
}
