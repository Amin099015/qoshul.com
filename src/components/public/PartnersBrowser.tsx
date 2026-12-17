"use client";

// Partnyorlar səhifəsinin brauzer hissəsi: filtr (Hamısı/Tur/Məkan), axtarış və iki görünüş —
// partnyor kartları və bütün komanda üzvlərinin profilləri.

import { useMemo, useState } from "react";
import { PartnerCard, StaffCard, type PartnerShowcaseData, type StaffMember } from "./Partners";

type View = "partnyorlar" | "komanda";
type Filter = "all" | "TOUR" | "VENUE";

export function PartnersBrowser({ partners }: { partners: PartnerShowcaseData[] }) {
  const [view, setView] = useState<View>("partnyorlar");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase("az");
    return partners.filter((p) => {
      if (filter !== "all" && p.type !== filter) return false;
      if (!needle) return true;
      const hay = [p.name, p.category, p.subcategory ?? "", p.address ?? "", p.contactPerson, ...p.staff.map((s) => `${s.fullName} ${s.position ?? ""}`)]
        .join(" ")
        .toLocaleLowerCase("az");
      return hay.includes(needle);
    });
  }, [partners, filter, q]);

  const staffPairs = useMemo(() => {
    const out: { member: StaffMember; partnerName: string; partnerType: "TOUR" | "VENUE" }[] = [];
    for (const p of filtered) for (const s of p.staff) out.push({ member: s, partnerName: p.name, partnerType: p.type });
    return out;
  }, [filtered]);

  const tabs: { key: View; label: string; count: number }[] = [
    { key: "partnyorlar", label: "Partnyorlar", count: filtered.length },
    { key: "komanda", label: "Komanda üzvləri", count: staffPairs.length },
  ];

  const chips: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "Hamısı", count: partners.length },
    { key: "TOUR", label: "Tur şirkətləri", count: partners.filter((p) => p.type === "TOUR").length },
    { key: "VENUE", label: "Məkanlar", count: partners.filter((p) => p.type === "VENUE").length },
  ];

  return (
    <div>
      {/* İdxal paneli: görünüş + filtr + axtarış */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setView(t.key)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                view === t.key ? "bg-green-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${view === t.key ? "bg-green-600/40 text-white" : "bg-slate-100 text-slate-500"}`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c.key}
                onClick={() => setFilter(c.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition ${
                  filter === c.key ? "bg-green-700 text-white ring-green-700" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300"
                }`}
              >
                {c.label} · {c.count}
              </button>
            ))}
          </div>
          <div className="relative">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ad, vəzifə, partnyor axtar..."
              className="w-56 rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 shadow-sm transition focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/15"
            />
          </div>
        </div>
      </div>

      {/* Partnyor kartları görünüşü */}
      {view === "partnyorlar" && (
        <>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {filtered.map((p) => (
              <PartnerCard key={p.id} partner={p} />
            ))}
          </div>
          {filtered.length === 0 && <Empty label="Bu filtrə uyğun partnyor tapılmadı." />}
        </>
      )}

      {/* Komanda üzvləri görünüşü — bütün işçi profilləri */}
      {view === "komanda" && (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {staffPairs.map(({ member, partnerName }) => (
              <StaffCard key={member.id} member={member} partnerName={partnerName} />
            ))}
          </div>
          {staffPairs.length === 0 && <Empty label="Bu filtrə uyğun işçi profili tapılmadı." />}
        </>
      )}
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 px-8 py-16 text-center">
      <p className="font-display text-lg font-bold text-slate-700">{label}</p>
      <p className="mt-2 text-sm text-slate-500">Filtr və ya axtarış sözünü dəyişin.</p>
    </div>
  );
}
