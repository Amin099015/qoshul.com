"use client";

// Qoşul — Partnyor və Komanda komponentləri (ictimai vitrin)
// B2B qayda: burada satış/səbət YOXDUR — sadəcə tanıtım profilləri və «Qoşul tətbiqində aç» deep link-i.

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/kit";

// ---------- növlər ----------

export interface StaffMember {
  id: string;
  fullName: string | null;
  position: string | null;
  photoUrl: string | null;
  bio: string | null;
  role: string; // MANAGER | CHECKIN_STAFF
  active: boolean;
}

export interface PartnerShowcaseData {
  id: string;
  name: string;
  type: "TOUR" | "VENUE";
  logoUrl: string | null;
  verified: boolean;
  since: string;
  category: string;
  subcategory: string | null;
  address: string | null;
  contactPerson: string;
  phone: string | null;
  stats: { activeTours: number; venues: number; staff: number };
  staff: StaffMember[];
}

// ---------- köməkçilər ----------

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? "").join("").toUpperCase();
}

// Ad hash-ından təkrarolunmaz, lakin sabit qram başlığı rəngi
function avatarGradient(name: string): string {
  const palettes = [
    "from-green-600 to-emerald-400",
    "from-orange-500 to-amber-300",
    "from-sky-600 to-cyan-400",
    "from-violet-600 to-purple-400",
    "from-rose-600 to-pink-400",
    "from-teal-600 to-teal-300",
  ];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 997;
  return palettes[h % palettes.length];
}

export function roleLabel(role: string): string {
  return role === "MANAGER" ? "Menecer" : "Check-in işçisi";
}

const typeMeta = {
  TOUR: {
    label: "Tur şirkəti",
    badge: "bg-green-100 text-green-800",
    chip: "bg-green-50 text-green-700 ring-green-600/20",
    accent: "text-green-700",
    dot: "bg-green-500",
  },
  VENUE: {
    label: "Məkan",
    badge: "bg-orange-100 text-orange-800",
    chip: "bg-orange-50 text-orange-700 ring-orange-600/20",
    accent: "text-orange-600",
    dot: "bg-orange-500",
  },
} as const;

// ---------- İşçi avatarı ----------

export function StaffAvatar({ member, size = "md" }: { member: StaffMember; size?: "sm" | "md" | "lg" }) {
  const px = { sm: "h-9 w-9 text-xs", md: "h-12 w-12 text-sm", lg: "h-20 w-20 text-xl" }[size];
  const name = member.fullName ?? "?";
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${avatarGradient(name)} font-bold text-white shadow-inner ${px}`}
      title={`${name}${member.position ? ` — ${member.position}` : ""}`}
    >
      {member.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={member.photoUrl} alt={`${name} — profil şəkli`} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}

// ---------- İşçi profili kartı ----------

export function StaffCard({ member, partnerName }: { member: StaffMember; partnerName?: string }) {
  return (
    <article className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg">
      <div className="relative">
        <StaffAvatar member={member} size="lg" />
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-white ${member.active ? "bg-green-500" : "bg-slate-300"}`}
          title={member.active ? "Aktiv işçi" : "Dəvət gözləyir"}
        />
      </div>
      <h4 className="mt-4 font-display text-base font-bold leading-snug text-slate-900">{member.fullName}</h4>
      {member.position && <p className="mt-0.5 text-sm font-semibold text-green-700">{member.position}</p>}
      {partnerName && (
        <p className="mt-1 flex items-center justify-center gap-1 text-xs text-slate-400">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>
          {partnerName}
        </p>
      )}
      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
        {member.role === "MANAGER" ? (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 4 5 1-3 4 1 5-5-2-5 2 1-5-3-4 5-1z"/></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg>
        )}
        {roleLabel(member.role)}
      </span>
      {member.bio && <p className="mt-3 text-xs leading-relaxed text-slate-500">{member.bio}</p>}
    </article>
  );
}

// ---------- İşçilər sətri (avatar yığını + say) ----------

export function StaffStack({ staff }: { staff: StaffMember[] }) {
  const shown = staff.slice(0, 4);
  const more = staff.length - shown.length;
  return (
    <div className="flex items-center">
      <div className="flex -space-x-3">
        {shown.map((s) => (
          <span key={s.id} className="rounded-full ring-2 ring-white transition-transform hover:z-10 hover:-translate-y-0.5">
            <StaffAvatar member={s} size="sm" />
          </span>
        ))}
      </div>
      {more > 0 && (
        <span className="ml-3 inline-flex h-9 items-center rounded-full bg-slate-100 px-3 text-xs font-bold text-slate-600 ring-2 ring-white">
          +{more}
        </span>
      )}
      <span className="ml-2 text-xs font-medium text-slate-400">{staff.length} nəfərlik komanda</span>
    </div>
  );
}

// ---------- Partnyor kartı ----------

export function PartnerCard({ partner, showStaff }: { partner: PartnerShowcaseData; showStaff?: boolean }) {
  const [open, setOpen] = useState(false);
  const meta = typeMeta[partner.type];
  const team = partner.staff;
  const shownTeam = showStaff === false ? [] : open ? team : team.slice(0, 4);

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Başlıq zolağı — tipə görə aksent */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${partner.type === "TOUR" ? "from-green-700 via-green-500 to-emerald-400" : "from-orange-600 via-orange-400 to-amber-300"}`} />

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-start gap-4">
          {/* Loqo */}
          <span className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 shadow-inner">
            {partner.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partner.logoUrl} alt={`${partner.name} loqosu`} className="h-full w-full object-cover" />
            ) : (
              <span className="font-display text-lg font-extrabold text-slate-500">{initialsOf(partner.name)}</span>
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-bold leading-tight text-slate-900">{partner.name}</h3>
              {partner.verified && (
                <span title="Qoşul tərəfindən təsdiqlənmiş partnyor" className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-green-600/20">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 2.4 3.3-.5.7 3.3 3 1.5-1.5 3 1.5 3-3 1.5-.7 3.3-3.3-.5L12 22l-2.4-2.4-3.3.5-.7-3.3-3-1.5 1.5-3-1.5-3 3-1.5.7-3.3 3.3.5L12 2z"/><path d="M10.2 15.5l-2.3-2.3 1.1-1.1 1.2 1.2 3.6-3.6 1.1 1.1-4.7 4.7z" fill="#DCFCE7"/></svg>
                  Təsdiqlənib
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${meta.chip}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">{partner.category}</span>
              {partner.subcategory && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">{partner.subcategory}</span>}
            </div>
          </div>
        </div>

        {partner.address && (
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-7-5.1-7-11a7 7 0 1 1 14 0c0 5.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>
            {partner.address}
          </p>
        )}

        {/* Statistika */}
        <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/60">
          {[
            partner.type === "TOUR" ? { v: partner.stats.activeTours, l: "Aktiv tur" } : { v: partner.stats.venues, l: "Məkan" },
            { v: partner.stats.staff, l: "İşçi" },
            { v: new Date(partner.since).getFullYear(), l: "Qoşuldan" },
          ].map((s) => (
            <div key={s.l} className="px-3 py-2.5 text-center">
              <div className="font-display text-lg font-extrabold text-slate-900">{s.v}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{s.l}</div>
            </div>
          ))}
        </div>

        {/* Komanda */}
        {team.length > 0 && (
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Komanda</p>
              {team.length > 4 && (
                <button onClick={() => setOpen(!open)} className="text-xs font-semibold text-green-700 hover:underline">
                  {open ? "Gizlət" : `Hamısını gör (${team.length})`}
                </button>
              )}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {shownTeam.map((s) => (
                <StaffCard key={s.id} member={s} partnerName={partner.name} />
              ))}
            </div>
            {!open && team.length > 4 && (
              <button onClick={() => setOpen(true)} className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-3 text-left transition hover:border-slate-400">
                <span className="flex -space-x-3">
                  {team.slice(4, 7).map((s) => (
                    <span key={s.id} className="rounded-full ring-2 ring-slate-100">
                      <StaffAvatar member={s} size="sm" />
                    </span>
                  ))}
                </span>
                <span className="text-sm font-semibold text-slate-600">+{team.length - 4} işçinin profilini gör</span>
              </button>
            )}
          </div>
        )}

        {/* Əlaqə + keçid */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-700">{partner.contactPerson}</p>
            {partner.phone && <p className="truncate text-xs text-slate-400">{partner.phone}</p>}
          </div>
          <Link
            href="/partnyorlar"
            className="shrink-0 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Partnyorlar →
          </Link>
        </div>
      </div>
    </article>
  );
}

// ---------- Komanda bölməsi (ana səhifə üçün) ----------

export function PartnerTeamStrip({ partner }: { partner: PartnerShowcaseData }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl">
            {partner.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partner.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-green-700 text-xs font-bold text-white">{initialsOf(partner.name)}</span>
            )}
          </span>
          <p className="truncate font-display text-sm font-bold text-slate-900">{partner.name}</p>
        </div>
      </div>
      <StaffStack staff={partner.staff} />
    </div>
  );
}
