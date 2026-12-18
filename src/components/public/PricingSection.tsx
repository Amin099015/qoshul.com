"use client";

// QİYMƏTLƏR — yumşaq şüşə effektli 2-li keçid (Segmented Toggle):
// [ Məkanlar ] | [ Tur şirkətləri ]. Dəqiq qiymətlər və qəpik şərtləri.
import Link from "next/link";
import { useState } from "react";

type Tab = "venue" | "tour";

interface PriceCard {
  name: string;
  price: string;
  perLead: string;
  tag?: string;
  accent: boolean;
  features: { text: string; included: boolean }[];
  cta: string;
  sub?: string;
}

const VENUE_CARDS: PriceCard[] = [
  {
    name: "Standart",
    price: "0 AZN",
    perLead: "+ 20 qəpik / yönləndirilən müştəri",
    accent: false,
    cta: "Standart ilə başla",
    sub: "Bilməcli başlanğıc",
    features: [
      { text: "Platformada sadə görünüş", included: true },
      { text: "Şəkil qalereyası və əlavə paylaşım yoxdur", included: false },
    ],
  },
  {
    name: "Plus",
    price: "50 AZN",
    perLead: "+ 30 qəpik / yönləndirilən müştəri",
    accent: false,
    cta: "Plus ilə başla",
    sub: "Görünən məkan profili",
    features: [
      { text: "Məkan şəkilləri və qalereya paylaşımı", included: true },
      { text: "Məkan haqqında geniş məlumat və təsvir", included: true },
    ],
  },
  {
    name: "Pro",
    price: "100 AZN",
    perLead: "+ 50 qəpik / yönləndirilən müştəri",
    tag: "VIP",
    accent: true,
    cta: "Pro ilə başla",
    sub: "Ən yüksək prioritet",
    features: [
      { text: "Platformada VIP önə çıxarma (prioritet görünüş)", included: true },
      { text: "Öz tədbir və elanlarını yaratma imkanı", included: true },
      { text: "Genişləndirilmiş məkan profili və şəkil qalereyası", included: true },
      { text: "AI analiz və digər AI xidmətləri açılır", included: true },
    ],
  },
];

const TOUR_CARDS: PriceCard[] = [
  {
    name: "Standart",
    price: "50 AZN",
    perLead: "+ 50 qəpik / yönləndirilən müştəri",
    accent: false,
    cta: "Standart ilə başla",
    sub: "Aktiv tur şirkəti",
    features: [
      { text: "Turlar, avtobuslar və elanlar yerləşdirmə", included: true },
      { text: "Önə çıxarma (boost) daxil deyil", included: false },
    ],
  },
  {
    name: "Pro",
    price: "100 AZN",
    perLead: "+ 50 qəpik / yönləndirilən müştəri",
    tag: "Önə çıxan",
    accent: true,
    cta: "Pro ilə başla",
    sub: "Prioritet üz qabağında",
    features: [
      { text: "Turlar, avtobuslar və elanlar yerləşdirmə", included: true },
      { text: "Platformada prioritet önə çıxarma (boost)", included: true },
      { text: "AI analiz və digər AI xidmətləri açılır", included: true },
    ],
  },
];

export function PricingSection() {
  const [tab, setTab] = useState<Tab>("venue");
  const cards = tab === "venue" ? VENUE_CARDS : TOUR_CARDS;

  return (
    <div>
      {/* Şüşə Segmented Toggle: [ Məkanlar ] | [ Tur şirkətləri ] */}
      <div className="flex justify-center">
        <div className="glass relative inline-flex rounded-full p-1.5">
          <span
            aria-hidden
            className="absolute inset-y-1.5 left-1.5 rounded-full bg-white shadow-md ring-1 ring-black/5 transition-all duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: "calc(50% - 6px)", transform: tab === "tour" ? "translateX(100%)" : "translateX(0)" }}
          />
          <button
            onClick={() => setTab("venue")}
            role="tab"
            aria-selected={tab === "venue"}
            className={`relative z-10 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors duration-300 sm:px-8 ${
              tab === "venue" ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Məkanlar
          </button>
          <button
            onClick={() => setTab("tour")}
            role="tab"
            aria-selected={tab === "tour"}
            className={`relative z-10 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors duration-300 sm:px-8 ${
              tab === "tour" ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Tur şirkətləri
          </button>
        </div>
      </div>

      {/* Kartlar */}
      <div
        key={tab}
        className={`mt-10 grid gap-6 ${tab === "venue" ? "lg:grid-cols-3" : "mx-auto lg:grid-cols-2 lg:max-w-4xl"}`}
      >
        {cards.map((c, i) => (
          <div
            key={c.name}
            style={{ animationDelay: `${i * 90}ms` }}
            className={`glass-hover animate-fade-up sheen relative flex flex-col overflow-hidden rounded-[1.75rem] p-7 ${
              c.accent
                ? "border-orange-200/80 bg-gradient-to-b from-orange-50/90 to-white/60 shadow-[0_20px_60px_-16px_rgba(249,115,22,0.35)] backdrop-blur-2xl ring-1 ring-orange-200/60"
                : "glass"
            }`}
          >
            {/* Başlıq */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className={`font-display text-lg font-extrabold ${c.accent ? "text-orange-600" : "text-slate-900"}`}>{c.name}</h3>
                {c.sub && <p className="mt-0.5 text-xs font-medium text-slate-400">{c.sub}</p>}
              </div>
              {c.tag && (
                <span className="rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-md shadow-orange-500/30">
                  {c.tag}
                </span>
              )}
            </div>

            {/* Qiymət */}
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className={`font-display text-4xl font-extrabold tracking-tight ${c.accent ? "text-slate-900" : "text-slate-900"}`}>
                {c.price}
              </span>
              <span className="text-sm font-medium text-slate-400">/ ay</span>
            </div>
            {/* Qəpik şərti */}
            <span
              className={`mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                c.accent ? "bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/20" : "bg-green-500/10 text-green-700 ring-1 ring-green-500/20"
              }`}
            >
              {c.perLead}
            </span>

            {/* Xüsusiyyətlər */}
            <ul className="mt-6 flex-1 space-y-3">
              {c.features.map((f) => (
                <li key={f.text} className="flex items-start gap-2.5 text-sm leading-snug">
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full ${
                      f.included ? "bg-green-500/12" : "bg-slate-400/10"
                    }`}
                  >
                    {f.included ? (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                    ) : (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round"><path d="M7 7l10 10M17 7L7 17" /></svg>
                    )}
                  </span>
                  <span className={f.included ? "text-slate-600" : "text-slate-400"}>{f.text}</span>
                </li>
              ))}
            </ul>

            {/* CTA */}
            <Link
              href="/qeydiyyat"
              className={`mt-7 rounded-2xl px-5 py-3 text-center text-sm font-semibold transition ${
                c.accent ? "btn-liquid sheen relative text-white" : "btn-glass text-slate-700"
              }`}
            >
              {c.cta}
            </Link>
          </div>
        ))}
      </div>

      {/* QEYD — dəqiq mətn */}
      <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-slate-400">
        Hər müştəri üzrə qəpik ödənişi yalnız Qoşul tətbiqi vasitəsilə sizə yönləndirilən real istifadəçilərə tətbiq olunur.
      </p>
    </div>
  );
}
