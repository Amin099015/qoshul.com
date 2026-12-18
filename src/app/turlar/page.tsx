import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { ShowcaseBrowser } from "@/components/public/ShowcaseBrowser";

export const metadata: Metadata = {
  title: "Canlı Turlar",
  description: "Qoşul platformasındakı aktiv turlar — qatılmaq üçün mobil tətbiqdə açın.",
};

export default function TurlarPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Vitrin</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900">Canlı turlar</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">
            Bütün aktiv turlar — filtrləyin, baxın və maraq oyandıran tura <strong>Qoşul tətbiqində</strong> qoşulun.
            Bu bölmə satış sübutu və SEO üçün ictimaidir.
          </p>
        </div>
        <ShowcaseBrowser mode="tour" />
      </main>
    </PublicShell>
  );
}
