import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Scale } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { PricingSection } from "@/components/public/PricingSection";

export const metadata: Metadata = {
  title: "Qiymətlər",
  description: "Məkanlar və tur şirkətləri üçün abunə paketləri — 30 günlük ödəniş + yönləndirilən müştəri başına qəpik.",
};

export const dynamic = "force-dynamic";

const faqs = [
  { q: "Ödənişlərə komissiya tətbiq olunurmu?", a: "Xeyr. Ödənişlər onlayn kart ödənişi ilə deyil, rəsmi e-poçt üzərindən bank kartı köçürməsi və çek təsdiqi ilə həyata keçirilir — App Store və Google Play komissiyaları tətbiq olunmur." },
  { q: "Paketləri dəyişə bilərəmmi?", a: "Bəli, istənilən vaxt panelinizdəki «Abunəlik və Ödənişlər» bölməsindən paketi seçib yeni ödəniş sorğusu göndərə bilərsiniz; çeki təsdiqlənəndən sonra yeni paket 30 gün aktiv olur." },
  { q: "Qəpik ödənişi nə vaxt tətbiq olunur?", a: "Hər müştəri üzrə qəpik ödənişi yalnız Qoshul tətbiqi vasitəsilə sizə yönləndirilən real istifadəçilərə tətbiq olunur — tətbiqdən gəlməyən qonaqlara görə ödəniş yoxdur." },
];

export default function QiymetlerPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Abunəlik</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">Qiymətlər</h1>
            <p className="mt-4 text-base leading-relaxed text-slate-500">
              Məkanlar və tur şirkətləri üçün şəffaf paketlər — 30 günlük abonə və yönləndirilən
              müştəri başına qəpik modeli ilə.
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-12" delay={80}>
          <PricingSection />
        </Reveal>

        {/* Kim üçün nə faydalıdır */}
        <Reveal className="mt-16">
          <div className="glass grid gap-6 overflow-hidden rounded-[2rem] p-8 md:grid-cols-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Məkanlar üçün</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                Boş masa sayını canlı yeniləyin — dərhal tətbiqdə görünür. Zonalar (əsas zal, terrassa, VIP),
                kampaniya elanları, QR check-in və iş saatları idarəetməsi bir paneldə.
              </p>
            </div>
            <div className="md:border-l md:border-white/80 md:pl-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Tur şirkətləri üçün</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                Avtobus oturacaq xəritəsi (Sprinter 20 → Avtobus 45), oflayn satılan yerlərin bağlanması,
                marşrut mərhələləri, iştirakçı siyahısı ixracı (Excel) və sərnişin QR check-in.
              </p>
            </div>
          </div>
        </Reveal>

        {/* FAQ */}
        <div className="mx-auto max-w-3xl pb-4">
          <Reveal className="mt-16">
            <h2 className="text-center font-display text-2xl font-extrabold tracking-tight text-slate-900">Qiymətlər barədə suallar</h2>
          </Reveal>
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <Reveal key={i} delay={i * 60}>
                <details className="glass group rounded-[1.5rem] p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-bold text-slate-900">
                    {f.q}
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-700 transition-transform duration-300 group-open:rotate-45">
                      <Plus size={13} aria-hidden />
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="glass mx-auto mt-10 flex max-w-3xl flex-col items-center gap-4 rounded-[1.75rem] p-6 text-center sm:flex-row sm:text-left">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                <Scale size={20} aria-hidden />
              </span>
              <p className="text-sm leading-relaxed text-slate-500">
                Tariflərin tam hüquqi şərtləri — ödəniş, yenilənmə, ləğv və gecikmə halları{" "}
                <Link href="/muqavile" className="font-semibold text-green-700 underline underline-offset-2">
                  Partnyorluq və Abunəlik Şərtləri
                </Link>{" "}
                səhifəsində izah olunub.
              </p>
            </div>
          </Reveal>
          <Reveal>
            <p className="mt-8 text-center text-sm text-slate-500">
              Hazırsınızsınız?{" "}
              <Link href="/qeydiyyat" className="font-semibold text-green-700 underline underline-offset-2">Partnyor kimi müraciət edin</Link>.
            </p>
          </Reveal>
        </div>
      </main>
    </PublicShell>
  );
}
