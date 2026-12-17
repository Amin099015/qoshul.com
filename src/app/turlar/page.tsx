import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ShowcaseBrowser } from "@/components/public/ShowcaseBrowser";

export const metadata: Metadata = {
  title: "Canlı Turlar",
  description: "Qoşul platformasındakı aktiv turlar — qatılmaq üçün mobil tətbiqdə açın.",
};

export default function TurlarPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900">Canlı turlar vitrini</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            Bütün aktiv turlar — filtrləyin, baxın və maraq oyandıran tura <strong>Qoşul tətbiqində</strong> qoşulun.
            Bu bölmə satış sübutu və SEO üçün ictimaidir.
          </p>
        </div>
        <ShowcaseBrowser mode="tour" />
      </main>
      <PublicFooter />
    </div>
  );
}
