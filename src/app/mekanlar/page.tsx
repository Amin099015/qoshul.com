import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { ShowcaseBrowser } from "@/components/public/ShowcaseBrowser";

export const metadata: Metadata = {
  title: "Canlı Məkanlar",
  description: "Qoşul platformasındakı restoran, kafe və lounge-lar — canlı boş yer sayı ilə.",
};

export default function MekanlarPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Vitrin</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900">Canlı məkanlar</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">
            Restoran, kafe və lounge-lar (yalnız baxış üçün) — canlı boş masa sayı birbaşa paneldən gəlir.
            Qoşulmaq üçün <strong>Qoşul tətbiqində aç</strong> düyməsini istifadə edin.
          </p>
        </div>
        <ShowcaseBrowser mode="venue" />
      </main>
    </PublicShell>
  );
}
