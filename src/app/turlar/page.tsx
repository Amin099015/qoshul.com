import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { PhotoBackdrop } from "@/components/public/PhotoBackdrop";
import { ShowcaseBrowser } from "@/components/public/ShowcaseBrowser";

export const metadata: Metadata = {
  title: "Canlı Turlar",
  description: "Qoshul platformasındakı aktiv turlar — qatılmaq üçün mobil tətbiqdə açın.",
};

export default function TurlarPage() {
  return (
    <PublicShell bleed>
      {/* Səyahət/avtobus foto fonlu başlıq zolağı */}
      <PhotoBackdrop src="/bg/steps-bus.jpg" alt="" overlay="deep" speed={0.06}>
        <div className="mx-auto max-w-7xl px-4 pt-28 pb-14 sm:pt-32 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-300">Vitrin</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white drop-shadow-md">Canlı turlar</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80">
            Bütün aktiv turlar — filtrləyin, baxın və maraq oyandıran tura <strong className="text-white">Qoshul tətbiqində</strong> qoşulun.
            Bu bölmə satış sübutu və SEO üçün ictimaidir.
          </p>
        </div>
      </PhotoBackdrop>
      <main className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <ShowcaseBrowser mode="tour" />
      </main>
    </PublicShell>
  );
}
