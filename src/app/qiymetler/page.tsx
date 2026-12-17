import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { fmtAzn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Abunə Paketləri",
  description: "Məkanlar və tur şirkətləri üçün aylıq/illik paketlər — komissiyasız birbaşa veb ödəniş.",
};

export const dynamic = "force-dynamic";

const faqs = [
  { q: "Ödənişlərə komissiya tətbiq olunurmu?", a: "Xeyr. Veb üzərindən birbaşa abunə ödənişi qəbul edirik — App Store və Google Play komissiyaları (15–30%) tətbiq olunmur." },
  { q: "Paketləri dəyişə bilərəmmi?", a: "Bəli, istənilən vaxt panelinizdəki «Abunəlik və Ödənişlər» bölməsindən paketi yüksəldə və ya dəyişə bilərsiniz." },
  { q: "Qiymətlər dəyişə bilərmi?", a: "Qiymətlər Qoşul komandası tərəfindən Super Admin paneldən yenilənə bilər — bu səhifə dərhal yeni qiymətləri göstərir." },
];

export default async function QiymetlerPage() {
  let plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });

  // Plan cədvəli boşdursa default dəyərlərlə göstər (seed hələ işləməyibsə)
  if (plans.length === 0) {
    plans = [
      { id: "1", code: "STARTER", name: "Başlanğıc", audience: "Kiçik kafe və yeni tur qrupları", monthlyPrice: 49, yearlyPrice: 490, featuresJson: JSON.stringify({ features: ["Ayda 5 aktiv elan/tur", "Əsas vitrin görünüşü", "E-poçt dəstəyi", "QR Check-in"] }), popular: false, sortOrder: 1 },
      { id: "2", code: "PRO", name: "Biznes Pro", audience: "Restoran, lounge və aktiv tur şirkətləri", monthlyPrice: 99, yearlyPrice: 990, featuresJson: JSON.stringify({ features: ["Limitsiz elan/tur", "Avtobus oturacaq & masa xəritəsi", "Prioritet vitrin", "Geniş analitika", "3 işçi (staff) hesabı"] }), popular: true, sortOrder: 2 },
      { id: "3", code: "ENTERPRISE", name: "Korporativ", audience: "Şəbəkə restoranlar və böyük turizm agentlikləri", monthlyPrice: 199, yearlyPrice: 1990, featuresJson: JSON.stringify({ features: ["Çoxlu filial idarəetməsi", "Limitsiz işçi hesabı", "Fərdi kampaniya/banner", "Şəxsi menecer", "API inteqrasiyası"] }), popular: false, sortOrder: 3 },
    ] as typeof plans;
  }

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-extrabold text-slate-900">Abunə paketləri</h1>
          <p className="mt-3 text-slate-500">
            Məkanlar və tur şirkətləri üçün aylıq/illik paketlər — komissiyasız, birbaşa veb ödəniş.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {plans.map((p) => {
            const features = JSON.parse(p.featuresJson || "{}").features ?? [];
            const popular = p.popular;
            return (
              <div
                key={p.code}
                className={`relative flex flex-col rounded-2xl border bg-white p-7 shadow-sm ${popular ? "border-orange-500 ring-2 ring-orange-500/30" : "border-slate-200"}`}
              >
                {popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white shadow">
                    ƏN POPULYAR
                  </span>
                )}
                <h3 className="text-xl font-extrabold text-slate-900">{p.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{p.audience}</p>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-slate-900">{fmtAzn(p.monthlyPrice)}</span>
                  <span className="text-sm text-slate-400">/ay</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">və ya illik {fmtAzn(p.yearlyPrice)} (2 ay qənaət)</p>
                <ul className="mt-6 space-y-3">
                  {features.map((f: string) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <svg className="mt-0.5 h-4 w-4 shrink-0 text-green-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/qeydiyyat"
                  className={`mt-8 rounded-xl px-4 py-3 text-center text-sm font-semibold transition ${popular ? "bg-orange-500 text-white hover:bg-orange-600" : "bg-green-700 text-white hover:bg-green-800"}`}
                >
                  {popular ? "Biznes Pro ilə başla" : `${p.name} ilə başla`}
                </Link>
              </div>
            );
          })}
        </div>

        {/* Paket müqayisəsi: məkanlar vs tur şirkətləri */}
        <div className="mt-14 overflow-hidden rounded-2xl border border-slate-200">
          <div className="bg-slate-50 px-6 py-4">
            <h2 className="text-lg font-bold text-slate-900">Kim üçün nə faydalıdır?</h2>
          </div>
          <div className="grid md:grid-cols-2">
            <div className="border-t border-slate-200 p-6 md:border-r">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">🍽️ Məkanlar üçün</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Boş masa sayını canlı yeniləyin — dərhal tətbiqdə görünür. Zonalar (əsas zal, terrassa, VIP),
                kampaniya elanları («2 al 1 ödə»), QR Check-in və iş saatları idarəetməsi bir paneldə.
              </p>
            </div>
            <div className="border-t border-slate-200 p-6">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">🚌 Tur şirkətləri üçün</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Avtobus oturacaq xəritəsi (Sprinter 20 → Avtobus 45), oflayn satılan yerlərin bağlanması,
                marşrut mərhələləri, iştirakçı siyahısı ixracı (Excel/PDF) və sərnişin QR check-in.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <h2 className="text-center text-2xl font-extrabold text-slate-900">Qiymətlər barədə suallar</h2>
          <div className="mt-6 space-y-3">
            {faqs.map((f, i) => (
              <details key={i} className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-bold text-slate-900">
                  {f.q}
                  <span className="shrink-0 text-slate-400 transition group-open:rotate-45">＋</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
