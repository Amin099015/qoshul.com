import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { PhotoBackdrop } from "@/components/public/PhotoBackdrop";
import { ShowcaseBrowser } from "@/components/public/ShowcaseBrowser";

export const metadata: Metadata = {
  title: "Canlı Məkanlar",
  description: "Qoshul platformasındakı restoran, kafe və lounge-lar — canlı boş yer sayı ilə.",
};

export default function MekanlarPage() {
  return (
    <PublicShell bleed>
      {/* Terras/axşam foto fonlu başlıq zolağı */}
      <PhotoBackdrop src="/bg/terrace.jpg" alt="" overlay="deep" speed={0.06}>
        <div className="mx-auto max-w-7xl px-4 pt-28 pb-14 sm:pt-32 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-300">Vitrin</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white drop-shadow-md">Canlı məkanlar</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80">
            Restoran, kafe və lounge-lar (yalnız baxış üçün) — canlı boş masa sayı birbaşa paneldən gəlir.
            Qoshulmaq üçün <strong className="text-white">Qoshul tətbiqində aç</strong> düyməsini istifadə edin.
          </p>
        </div>
      </PhotoBackdrop>
      <main className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <ShowcaseBrowser mode="venue" />
      </main>
    </PublicShell>
  );
}
