"use client";

// Partnyorlar səhifəsinin brauzeri: filtr (Hamısı/Məkanlar/Tur şirkətləri),
// axtarış və partnyorların ÜMUMİ profil kartları (işçi profilləri yoxdur).

import { useMemo, useState } from "react";
import { PartnerProfileCard, type PartnerProfileData } from "./Partners";

type Filter = "all" | "TOUR" | "VENUE";

export function PartnersBrowser({ partners }: { partners: PartnerProfileData[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase("az");
    return partners.filter((p) => {
      if (filter !== "all" && p.type !== filter) return false;
      if (!needle) return true;
      const hay = [p.name, p.category, p.subcategory ?? "", p.address ?? "", ...p.amenities]
        .join(" ")
        .toLocaleLowerCase("az");
      return hay.includes(needle);
    });
  }, [partners, filter, q]);

  const chips: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "Hamısı", count: partners.length },
    { key: "VENUE", label: "Məkanlar", count: partners.filter((p) => p.type === "VENUE").length },
    { key: "TOUR", label: "Tur şirkətləri", count: partners.filter((p) => p.type === "TOUR").length },
  ];

  return (
    <div>
      {/* Axtarış + filtrlər — şüşə panel */}
      <div className="glass flex flex-col gap-4 rounded-[1.75rem] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button
              key={c.key}
              onClick={() => setFilter(c.key)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-all duration-300 ${
                filter === c.key
                  ? "bg-slate-900 text-white shadow-lg"
                  : "bg-white/70 text-slate-500 ring-1 ring-white/90 hover:text-slate-700"
              }`}
            >
              {c.label} · {c.count}
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <svg className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Partnyor, kateqoriya axtar..."
            className="w-full rounded-full bg-white/70 py-2.5 pl-10 pr-4 text-sm text-slate-700 ring-1 ring-white/90 transition placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/30"
          />
        </div>
      </div>

      {/* Kartlar */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {filtered.map((p) => (
          <PartnerProfileCard key={p.id} partner={p} />
        ))}
      </div>
      {filtered.length === 0 && <Empty label="Bu filtrə uyğun partnyor tapılmadı." />}
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <div className="glass mt-10 rounded-[1.75rem] px-8 py-16 text-center">
      <p className="font-display text-lg font-bold text-slate-700">{label}</p>
      <p className="mt-2 text-sm text-slate-500">Filtr və ya axtarış sözünü dəyişin.</p>
    </div>
  );
}
