import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ShowcaseBrowser } from "@/components/public/ShowcaseBrowser";

export const metadata: Metadata = {
  title: "Canlı Məkanlar",
  description: "Qoşul platformasındakı restoran, kafe və lounge-lar — canlı boş yer sayı ilə.",
};

export default function MekanlarPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900">Canlı məkanlar vitrini</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            Restoran, kafe və lounge-lar (yalnız baxış üçün) — canlı boş masa sayı birbaşa paneldən gəlir.
            Qoşulmaq üçün <strong>Qoşul tətbiqində aç</strong> düyməsini istifadə edin.
          </p>
        </div>
        <ShowcaseBrowser mode="venue" />
      </main>
      <PublicFooter />
    </div>
  );
}
