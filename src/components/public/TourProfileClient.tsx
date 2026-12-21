"use client";

// Turun və tur şirkətinin TAM ictimai profil səhifəsi — /tur/[id]
// İki rejim:
//   * mode="tour" — konkret tur: başlıq, qiymət, marşrut (timeline), boş yer sayı,
//     tətbiq CTA + 3-lü xəritə (toplanış nöqtəsi), media tabları;
//   * mode="company" — tur şirkəti: profil başlığı, park həcmi, aktiv turların
//     siyahısı (boş yerlərlə və /tur/[id] keçidləri), media tabları, depozit şərtləri.
import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Bus,
  CalendarDays,
  Clock,
  Coins,
  Flag,
  Images,
  MapPin,
  Play,
  Route as RouteIcon,
  Share2,
  Smartphone,
  Users,
} from "lucide-react";
import { Badge, Tabs } from "@/components/ui/kit";
import { AppOpenModal } from "./AppOpenModal";
import { MapChooser } from "./MapChooser";
import { PhotoGalleryGrid, ReelsGrid, type GalleryPhoto, type ReelItem } from "./ProfileMedia";
import { fmtAzn, fmtDate, fmtTime } from "@/lib/utils";

export interface TourProfileProps {
  mode: "tour" | "company";
  tour: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    city: string;
    priceAzn: number;
    startDatetime: string;
    startAddress: string | null;
    destination: string | null;
    lat: number | null;
    lng: number | null;
    availableSeats: number;
    totalSeats: number;
    timeline: { title: string; time?: string }[];
  } | null;
  company: {
    id: string;
    name: string;
    logoUrl: string | null;
    verified: boolean;
    category: string | null;
    address: string | null;
    lat: number | null;
    lng: number | null;
    fleetDescription: string | null;
    phone: string | null;
    activeTours: number;
    availableSeats: number;
  } | null;
  tours: {
    id: string;
    title: string;
    category: string;
    city: string;
    priceAzn: number;
    startDatetime: string;
    availableSeats: number;
    totalSeats: number;
    destination: string | null;
  }[];
  photos: GalleryPhoto[];
  reels: ReelItem[];
  deposit: { enabled: boolean; amount: number; per: string; note: string } | null;
  bio: string;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? "").join("").toUpperCase();
}

function Timeline({ items }: { items: { title: string; time?: string }[] }) {
  if (items.length === 0) return null;
  return (
    <ol className="relative space-y-4 border-l-2 border-dashed border-green-200 pl-6">
      {items.map((t, i) => (
        <li key={`${t.title}-${i}`} className="relative">
          <span className="absolute -left-[1.85rem] flex h-4 w-4 items-center justify-center rounded-full bg-green-700 ring-4 ring-green-100" aria-hidden />
          <p className="text-sm font-bold text-slate-800">{t.title}</p>
          {t.time && <p className="text-xs text-slate-400">{t.time}</p>}
        </li>
      ))}
    </ol>
  );
}

export function TourProfileClient({ mode, tour, company, tours, photos, reels, deposit, bio }: TourProfileProps) {
  const [tab, setTab] = useState("photos");
  const [appModal, setAppModal] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyProfileLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard icazəsi yoxdursa səssiz keç */ }
  }

  const name = mode === "tour" ? tour!.title : company!.name;
  const cover = photos[0]?.src ?? null;
  const perLabel = deposit?.per === "PERSON" ? "adam başı" : deposit?.per === "TABLE" ? "masa başı" : "ümumi";

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-2 sm:px-6">
      {/* ===== Profil başlığı ===== */}
      <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
        <div className="relative h-56 overflow-hidden bg-gradient-to-br from-green-100 to-emerald-50 sm:h-72">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(21,128,61,0.12),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(249,115,22,0.10),transparent_55%)]">
              <Bus size={44} strokeWidth={1.4} className="text-green-600/60" aria-hidden />
            </div>
          )}
          {mode === "company" && company!.logoUrl && (
            <span className="absolute left-4 top-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={company!.logoUrl} alt={`${company!.name} loqosu`} className="h-full w-full object-cover" />
            </span>
          )}
          <span className="absolute right-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-green-700 backdrop-blur">
            {mode === "tour" ? "Aktiv tur" : "Tur şirkəti"}
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">{name}</h1>
            {company?.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-bold text-green-700 ring-1 ring-green-500/25">
                <BadgeCheck size={13} aria-hidden /> Təsdiqlənmiş partnyor
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {mode === "tour" ? (
              <>
                <span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-bold text-green-700 ring-1 ring-green-500/20">{tour!.category}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{tour!.city}</span>
                <span className="rounded-full bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-600 ring-1 ring-orange-500/20">{fmtAzn(tour!.priceAzn)} / nəfər</span>
                {tour!.totalSeats > 0 && (
                  <Badge tone={tour!.availableSeats > 0 ? "green" : "slate"}>
                    {tour!.availableSeats > 0 ? `${tour!.availableSeats}/${tour!.totalSeats} boş yer` : "Yerlər dolub"}
                  </Badge>
                )}
              </>
            ) : (
              <>
                {company!.category && <span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-bold text-green-700 ring-1 ring-green-500/20">{company!.category}</span>}
                <Badge tone="green">{company!.activeTours} aktiv tur</Badge>
                <Badge tone="orange">{company!.availableSeats} boş yer</Badge>
              </>
            )}
          </div>

          {mode === "tour" && (
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-1.5"><CalendarDays size={15} className="text-green-700" aria-hidden /> {fmtDate(tour!.startDatetime)}</span>
              <span className="flex items-center gap-1.5"><Clock size={15} className="text-green-700" aria-hidden /> {fmtTime(tour!.startDatetime)}</span>
              {tour!.destination && <span className="flex items-center gap-1.5"><Flag size={15} className="text-orange-500" aria-hidden /> {tour!.destination}</span>}
            </p>
          )}

          {bio && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600">{bio}</p>}
          {mode === "tour" && tour!.description && (
            <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-slate-600">{tour!.description}</p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-600">
            {mode === "tour" && tour!.lat != null && tour!.lng != null && tour!.startAddress && (
              <MapChooser target={{ lat: tour!.lat, lng: tour!.lng, name: tour!.title }} label={`Toplanış: ${tour!.startAddress}`} />
            )}
            {mode === "company" && company!.address && (
              company!.lat != null && company!.lng != null ? (
                <MapChooser target={{ lat: company!.lat, lng: company!.lng, name: company!.name }} label={company!.address} />
              ) : (
                <span className="flex items-start gap-1.5"><MapPin size={15} className="mt-0.5 shrink-0 text-orange-500" aria-hidden /> {company!.address}</span>
              )
            )}
            {mode === "company" && company!.fleetDescription && (
              <span className="flex items-start gap-1.5"><Bus size={15} className="mt-0.5 shrink-0 text-green-700" aria-hidden /> Park: {company!.fleetDescription}</span>
            )}
            {mode === "company" && company!.phone && (
              <a href={`tel:${company!.phone.replace(/[\s()-]/g, "")}`} className="flex items-center gap-1.5 transition hover:text-green-700">
                <Users size={15} className="text-green-700" aria-hidden /> {company!.phone}
              </a>
            )}
          </div>

          {/* Depozit tələbi — rezervasiya/tur üçün */}
          {deposit?.enabled && (
            <div className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-relaxed text-orange-900">
              <strong className="font-bold flex items-center gap-1.5"><Coins size={14} aria-hidden /> Depozit tələbi:</strong>{" "}
              {deposit.amount.toFixed(deposit.amount % 1 ? 2 : 0)} AZN ({perLabel}) — {mode === "tour" ? "bu tura" : "rezervasiyalar üçün"}.
              {deposit.note && <span className="mt-1 block text-xs text-orange-700">{deposit.note}</span>}
            </div>
          )}

          {/* CTA — yalnız mobil tətbiqdə rezervasiya */}
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setAppModal(true)}
                className="inline-flex items-center gap-2 rounded-full bg-green-700 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-green-800"
              >
                <Smartphone size={16} aria-hidden /> Qoshul tətbiqində aç və yerini tut
              </button>
              <button
                onClick={copyProfileLink}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-green-300 hover:text-green-700"
              >
                <Share2 size={15} aria-hidden /> {copied ? "Link kopyalandı" : "Profil linkini kopyala"}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir.</p>
          </div>
        </div>
      </div>

      {/* ===== Tablar ===== */}
      <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <Tabs
          tabs={[
            { id: "photos", label: `Şəkillər / Postlar (${photos.length})`, icon: <Images size={14} aria-hidden /> },
            { id: "reels", label: `Reels / Videolar (${reels.length})`, icon: <Play size={14} aria-hidden /> },
            mode === "tour"
              ? { id: "route", label: "Marşrut", icon: <RouteIcon size={14} aria-hidden /> }
              : { id: "tours", label: `Aktiv turlar (${tours.length})`, icon: <Bus size={14} aria-hidden /> },
          ]}
          active={tab}
          onChange={setTab}
        />
        <div className="mt-6">
          {tab === "photos" && <PhotoGalleryGrid photos={photos} />}
          {tab === "reels" && <ReelsGrid reels={reels} />}
          {tab === "route" && mode === "tour" && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <p className="mb-4 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                <RouteIcon size={12} aria-hidden /> Marşrut xətti — toplanışdan dönüşə
              </p>
              <Timeline items={tour!.timeline} />
            </div>
          )}
          {tab === "tours" && mode === "company" && (
            tours.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-400">
                Aktiv tur yoxdur.
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {tours.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/tur/${t.id}`}
                      className="group flex h-full flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-green-300 hover:bg-green-50/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold leading-snug text-slate-800 group-hover:text-green-700">{t.title}</p>
                        <ArrowUpRight size={15} className="mt-0.5 shrink-0 text-slate-300 group-hover:text-green-700" aria-hidden />
                      </div>
                      <p className="text-xs text-slate-500">{fmtDate(t.startDatetime)} • {fmtTime(t.startDatetime)}{t.destination ? ` • ${t.destination}` : ""}</p>
                      <div className="mt-auto flex items-center justify-between pt-1">
                        <span className="text-sm font-extrabold text-slate-900">{fmtAzn(t.priceAzn)}</span>
                        <span className={`text-xs font-bold ${t.availableSeats > 0 ? "text-green-700" : "text-slate-400"}`}>
                          {t.totalSeats > 0 ? `${t.availableSeats}/${t.totalSeats} boş` : ""}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </div>

      <AppOpenModal
        open={appModal}
        onClose={() => setAppModal(false)}
        itemId={mode === "tour" ? tour!.id : company!.id}
        itemType="tour"
        title={name}
      />
    </div>
  );
}
