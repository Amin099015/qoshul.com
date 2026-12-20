"use client";

// Qiymətlər — yumşaq şüşə effektli 2-li keçid (Segmented Toggle):
// [ Məkanlar ] | [ Tur şirkətləri ]. Qiymətlər Rust pricing_plans-dan gəlir.
import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import type { PricingData, PricingPlan } from "@/lib/pricing";

type Tab = "venue" | "tour";

export function PricingTabs({ pricing }: { pricing: PricingData }) {
  const [tab, setTab] = useState<Tab>("venue");
  const cards: PricingPlan[] = tab === "venue" ? pricing.venue : pricing.tour;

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
      <div key={tab} className="mt-10 grid gap-6 lg:grid-cols-3">
        {cards.map((c, i) => {
          const accent = c.popular || c.code.includes("PRO") || c.code.includes("VIP");
          return (
            <div
              key={c.code}
              style={{ animationDelay: `${i * 90}ms` }}
              className={`glass-hover animate-fade-up sheen relative flex flex-col overflow-hidden rounded-[1.75rem] p-7 ${
                accent
                  ? "border-orange-200/80 bg-gradient-to-b from-orange-50/90 to-white/60 shadow-[0_20px_60px_-16px_rgba(249,115,22,0.35)] backdrop-blur-2xl ring-1 ring-orange-200/60"
                  : "glass"
              }`}
            >
              {/* Başlıq */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className={`font-display text-lg font-extrabold ${accent ? "text-orange-600" : "text-slate-900"}`}>{c.name}</h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-400">{c.monthlyPrice === 0 ? "Pulsuz başlanğıc" : "30 günlük abunə"}</p>
                </div>
                {c.tag && (
                  <span className="rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-md shadow-orange-500/30">
                    {c.tag}
                  </span>
                )}
              </div>

              {/* Qiymət */}
              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold tracking-tight text-slate-900">
                  {c.monthlyPrice} AZN
                </span>
                <span className="text-sm font-medium text-slate-400">/ ay</span>
              </div>
              {/* Qəpik şərti */}
              <span
                className={`mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                  accent ? "bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/20" : "bg-green-500/10 text-green-700 ring-1 ring-green-500/20"
                }`}
              >
                + {c.perLeadQapik} qəpik / yönləndirilən müştəri
              </span>

              {/* Xüsusiyyətlər */}
              <ul className="mt-6 flex-1 space-y-3">
                {c.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm leading-snug">
                    <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-green-500/12">
                      <Check size={10} strokeWidth={3} className="text-green-600" aria-hidden />
                    </span>
                    <span className="text-slate-600">{f}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Link
                href="/qeydiyyat"
                className={`mt-7 rounded-2xl px-5 py-3 text-center text-sm font-semibold transition ${
                  accent ? "btn-liquid sheen relative text-white" : "btn-glass text-slate-700"
                }`}
              >
                {c.monthlyPrice === 0 ? "Pulsuz başla" : `${c.name} ilə başla`}
              </Link>
            </div>
          );
        })}
      </div>

      {/* QEYD — dəqiq mətn */}
      <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-slate-400">
        Hər müştəri üzrə qəpik ödənişi yalnız Qoshul tətbiqi vasitəsilə sizə yönləndirilən real istifadəçilərə tətbiq olunur.
      </p>
    </div>
  );
}
