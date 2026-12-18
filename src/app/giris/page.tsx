import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { PhotoBackdrop } from "@/components/public/PhotoBackdrop";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Panelə Giriş",
  description: "Təsdiq kodu ilə ilk aktivləşdirmə və ya mövcud partnyorlar üçün e-poçt/şifrə girişi.",
};

export default function GirisPage() {
  return (
    <PublicShell>
      {/* Axşam şəhər işıqları fonu üzərində mərkəzləşmiş şüşə giriş kartı */}
      <PhotoBackdrop src="/bg/giris-city.jpg" alt="" overlay="deep" speed={0.05} className="min-h-[calc(100vh-5rem)] flex items-center">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <LoginClient />
        </div>
      </PhotoBackdrop>
    </PublicShell>
  );
}
