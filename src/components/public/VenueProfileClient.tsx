"use client";

// Məkanın TAM ictimai profil səhifəsi — /mekan/[id]
// Profil başlığı (loqo, ad, təsdiq nişanı, kateqoriya, bio, iş saatları, ünvan + 3-lü xəritə),
// media tabları (Şəkillər/Postlar — lightbox; Reels — 9:16 pleyer; Tədbirlər/Kampaniyalar),
// məkan detalları (tutum, sahə, masa sayı, yerləşmə növü, xüsusiyyətlər) və
// fərdi kabinet/masa depozit siyahısı. CTA: «Qoshul tətbiqində aç və yerini tut» (QR + deep link).
import { useState } from "react";
import {
  Armchair,
  BadgeCheck,
  CalendarClock,
  Check,
  Clock,
  Coins,
  Images,
  MapPin,
  Play,
  Ruler,
  Smartphone,
  Share2,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Badge, Tabs } from "@/components/ui/kit";
import { AppOpenModal } from "./AppOpenModal";
import { MapChooser } from "./MapChooser";
import { PhotoGalleryGrid, ReelsGrid, type GalleryPhoto, type ReelItem } from "./ProfileMedia";
import { fmtAzn, fmtDateTime } from "@/lib/utils";

const LOCATION_LABELS: Record<string, string> = {
  INDOOR: "Qapalı məkan",
  OUTDOOR: "Açıq hava",
  BOTH: "Hər ikisi",
  SEASONAL: "Mövsümi",
};

const SPACE_STATUS_LABELS: Record<string, string> = {
  FREE: "Boş",
  RESERVED: "Rezerv olunub",
  OCCUPIED: "Dolu",
  CLOSED: "Müvəqqəti bağlı",
};

const SPACE_STATUS_TONES: Record<string, string> = {
  FREE: "bg-green-100 text-green-800",
  RESERVED: "bg-amber-100 text-amber-800",
  OCCUPIED: "bg-orange-100 text-orange-800",
  CLOSED: "bg-slate-200 text-slate-600",
};

export interface VenueProfileProps {
  venue: {
    id: string;
    name: string;
    city: string;
    address: string;
    category: string;
    subcategory: string | null;
    locationType: string | null;
    tableCount: number | null;
    capacity: number;
    areaSqm: number | null;
    openTime: string;
    closeTime: string;
    lat: number | null;
    lng: number | null;
    availableSeats: number;
  };
  partner: { id: string; name: string; logoUrl: string | null; verified: boolean };
  phone: string | null;
  photos: GalleryPhoto[];
  reels: ReelItem[];
  events: { id: string; title: string; description: string | null; kind: string; startAt: string | null }[];
  spaces: { id: string; kind: string; label: string; zone: string; status: string; seats: number; depositEnabled: boolean; depositAmount: number; depositNote: string }[];
  amenities: string[];
  bio: string;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? "").join("").toUpperCase();
}

export function VenueProfileClient({ venue, partner, phone, photos, reels, events, spaces, amenities, bio }: VenueProfileProps) {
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

  const cover = photos[0]?.src ?? null;
  const withDeposit = spaces.filter((s) => s.depositEnabled);
  const zones = Array.from(new Set(spaces.map((s) => s.zone)));
  const tables = spaces.filter((s) => s.kind === "TABLE").length;
  const cabinets = spaces.filter((s) => s.kind === "CABINET").length;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-2 sm:px-6">
      {/* ===== Profil başlığı ===== */}
      <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
        <div className="relative h-56 overflow-hidden bg-gradient-to-br from-orange-100 to-amber-50 sm:h-72">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={venue.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(249,115,22,0.12),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(21,128,61,0.10),transparent_55%)]">
              <span className="font-display text-5xl font-extrabold text-slate-300">{initialsOf(venue.name)}</span>
            </div>
          )}
          <span className="absolute left-4 top-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-slate-200">
            {partner.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partner.logoUrl} alt={`${partner.name} loqosu`} className="h-full w-full object-cover" />
            ) : (
              <span className="text-sm font-extrabold text-slate-500">{initialsOf(partner.name)}</span>
            )}
          </span>
          <span className="absolute right-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-orange-600 backdrop-blur">Məkan</span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">{venue.name}</h1>
            {partner.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-bold text-green-700 ring-1 ring-green-500/25">
                <BadgeCheck size={13} aria-hidden /> Təsdiqlənmiş partnyor
              </span>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-600 ring-1 ring-orange-500/20">{venue.category}</span>
            {venue.subcategory && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{venue.subcategory}</span>}
            {venue.locationType && <span className="rounded-full bg-slate-900/5 px-2.5 py-1 text-xs font-bold text-slate-600">{LOCATION_LABELS[venue.locationType] ?? venue.locationType}</span>}
            <span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-bold text-green-700 ring-1 ring-green-500/20">
              {venue.availableSeats > 0 ? `${venue.availableSeats} boş yer` : "Hazırda dolu"}
            </span>
          </div>

          {bio && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600">{bio}</p>}

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-600">
            <span className="flex items-center gap-1.5">
              <Clock size={15} className="text-orange-500" aria-hidden /> {venue.openTime} – {venue.closeTime}
            </span>
            {venue.lat != null && venue.lng != null ? (
              <MapChooser target={{ lat: venue.lat, lng: venue.lng, name: venue.name }} label={venue.address} />
            ) : (
              <span className="flex items-start gap-1.5">
                <MapPin size={15} className="mt-0.5 shrink-0 text-orange-500" aria-hidden /> {venue.address}, {venue.city}
              </span>
            )}
            {phone && (
              <a href={`tel:${phone.replace(/[\s()-]/g, "")}`} className="flex items-center gap-1.5 transition hover:text-green-700">
                <Users size={15} className="text-green-700" aria-hidden /> {phone}
              </a>
            )}
          </div>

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

      {/* ===== Məkan detalları ===== */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <Users size={16} className="mx-auto text-orange-500" aria-hidden />
          <div className="mt-2 font-display text-xl font-extrabold text-slate-900">{venue.capacity}</div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Tutum (nəfər)</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <UtensilsCrossed size={16} className="mx-auto text-green-700" aria-hidden />
          <div className="mt-2 font-display text-xl font-extrabold text-slate-900">{venue.tableCount ?? tables}</div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Masa</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <Ruler size={16} className="mx-auto text-green-700" aria-hidden />
          <div className="mt-2 font-display text-xl font-extrabold text-slate-900">{venue.areaSqm ? Math.round(venue.areaSqm) : "—"}</div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Sahə (m²)</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <Armchair size={16} className="mx-auto text-orange-500" aria-hidden />
          <div className="mt-2 font-display text-xl font-extrabold text-slate-900">{cabinets > 0 ? cabinets : "—"}</div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">VIP kabinet</div>
        </div>
      </div>

      {/* ===== Tablar: Şəkillər / Reels / Tədbirlər ===== */}
      <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <Tabs
          tabs={[
            { id: "photos", label: `Şəkillər / Postlar (${photos.length})`, icon: <Images size={14} aria-hidden /> },
            { id: "reels", label: `Reels / Videolar (${reels.length})`, icon: <Play size={14} aria-hidden /> },
            { id: "events", label: `Tədbirlər / Kampaniyalar (${events.length})`, icon: <CalendarClock size={14} aria-hidden /> },
          ]}
          active={tab}
          onChange={setTab}
        />
        <div className="mt-6">
          {tab === "photos" && <PhotoGalleryGrid photos={photos} />}
          {tab === "reels" && <ReelsGrid reels={reels} />}
          {tab === "events" && (
            events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-400">
                Aktiv elan yoxdur.
              </div>
            ) : (
              <ul className="space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={e.kind === "EVENT" ? "blue" : "orange"}>{e.kind === "EVENT" ? "Tədbir" : "Kampaniya"}</Badge>
                      <span className="text-sm font-bold text-slate-800">{e.title}</span>
                      {e.startAt && <span className="text-xs text-slate-500">{fmtDateTime(e.startAt)}</span>}
                    </div>
                    {e.description && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{e.description}</p>}
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </div>

      {/* ===== Fərdi kabinet/masa depozit siyahısı ===== */}
      {spaces.length > 0 && (
        <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Coins size={17} className="text-orange-500" aria-hidden /> Masa və kabinetlər — depozit şərtləri
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {spaces.length} yer ({tables} masa, {cabinets} kabinet) · {withDeposit.length} depozitli.
          </p>
          {zones.map((zone) => (
            <div key={zone} className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{zone}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {spaces.filter((s) => s.zone === zone).map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                    <span className="flex items-center gap-2">
                      {s.kind === "CABINET" ? <Armchair size={13} className="text-orange-500" aria-hidden /> : <UtensilsCrossed size={13} className="text-green-700" aria-hidden />}
                      <span className="text-sm font-semibold text-slate-800">{s.label}</span>
                      <span className="text-[11px] text-slate-400">{s.seats} nəfərlik</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${SPACE_STATUS_TONES[s.status] ?? SPACE_STATUS_TONES.FREE}`}>
                        {SPACE_STATUS_LABELS[s.status] ?? s.status}
                      </span>
                      <span className={`text-[11px] font-bold ${s.depositEnabled ? "text-orange-600" : "text-slate-400"}`}>
                        {s.depositEnabled ? `${fmtAzn(s.depositAmount)} depozit` : "depozitsiz"}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {withDeposit.length > 0 && (
            <ul className="mt-4 space-y-1 rounded-xl bg-orange-50 px-4 py-3 text-xs leading-relaxed text-orange-900 ring-1 ring-orange-200">
              {withDeposit.map((s) => (
                <li key={s.id} className="flex flex-wrap items-baseline gap-1">
                  <span className="font-bold">{s.label}</span> — {fmtAzn(s.depositAmount)} depozit
                  {s.depositNote && <span className="text-orange-700/90">· {s.depositNote}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ===== Seçilmiş xüsusiyyətlər ===== */}
      {amenities.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {amenities.map((a) => (
            <span key={a} className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 ring-1 ring-green-200">
              <Check size={11} strokeWidth={3} aria-hidden /> {a}
            </span>
          ))}
        </div>
      )}

      {/* ===== Xüsusiyyətlər + partner qeydi ===== */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[1.75rem] border border-slate-200 bg-white px-5 py-4 shadow-sm sm:px-7">
        <p className="text-xs font-medium text-slate-400">
          <Check size={12} className="mr-1 inline text-green-600" aria-hidden />
          Partnyor: <span className="font-bold text-slate-600">{partner.name}</span> — məlumatlar partnyorun öz panelindən dərhal sinxrondur.
        </p>
      </div>

      <AppOpenModal open={appModal} onClose={() => setAppModal(false)} itemId={venue.id} itemType="venue" title={venue.name} />
    </div>
  );
}
