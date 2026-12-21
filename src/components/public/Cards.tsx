"use client";

// Vitrin kartları — Canlı Turlar / Məkanlar (/turlar, /mekanlar).
// Kart üzərində YEGANƏ satış düyməsi: "Qoshul tətbiqində aç" — 'Al'/'Səbətə at' QADAĞANDIR.
// Bundan əlavə: "Profili tam bax" keçidi (ictimai tam profil səhifəsinə) və
// 3-lü xəritə seçimi (Google Maps / Apple Maps / OpenStreetMap) düyməsi.
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Bus, MapPin, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/kit";
import { AppOpenModal } from "./AppOpenModal";
import { MapChooser } from "./MapChooser";
import { fmtAzn, fmtDate, fmtTime } from "@/lib/utils";

export interface TourCardData {
  id: string;
  title: string;
  partnerName: string;
  verified: boolean;
  category: string;
  city: string;
  priceAzn: number;
  startDatetime: string;
  coverUrl: string | null;
  categoryLabel?: string;
  availableSeats: number;
  totalSeats: number;
  // Toplanış nöqtəsinin xəritə konumu (3-lü xəritə seçimi üçün)
  lat: number | null;
  lng: number | null;
}

export interface VenueCardData {
  id: string;
  name: string;
  partnerName: string;
  verified: boolean;
  category: string;
  city: string;
  locationType: string | null;
  openTime: string;
  closeTime: string;
  coverUrl: string | null;
  availableSeats: number;
  // Xəritə konumu (3-lü xəritə seçimi üçün)
  lat: number | null;
  lng: number | null;
}

// Kart üzərində YEGANƏ düymə: "Qoshul tətbiqində aç" — 'Al'/'Səbətə at' QADAĞANDIR.
const VENUE_LOCATION_LABELS: Record<string, string> = {
  INDOOR: "Qapalı məkan",
  OUTDOOR: "Açıq hava",
  BOTH: "Hər ikisi",
  SEASONAL: "Mövsümi",
};

export function TourCard({ tour }: { tour: TourCardData }) {
  const [modal, setModal] = useState(false);
  const scarce = tour.availableSeats > 0 && tour.availableSeats <= 4;
  const soldOut = tour.availableSeats === 0 && tour.totalSeats > 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {tour.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tour.coverUrl} alt={tour.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green-700 to-green-500">
            <Bus size={40} strokeWidth={1.6} className="text-white/90" aria-hidden />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur">
          {tour.category} • {tour.city}
        </span>
        {scarce && (
          <span className="absolute right-3 top-3 rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
            {tour.availableSeats} boş yer qaldı
          </span>
        )}
        {soldOut && (
          <span className="absolute right-3 top-3 rounded-full bg-slate-700/90 px-2.5 py-1 text-[11px] font-bold text-white">Yerlər dolub</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          <h3 className="flex-1 text-base font-bold leading-snug text-slate-900">{tour.title}</h3>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{tour.partnerName}</span>
          {tour.verified && (
            <span title="Qoshul tərəfindən təsdiqlənmiş partnyor" className="inline-flex items-center gap-0.5 text-green-700">
              <BadgeCheck size={13} strokeWidth={2} className="text-green-700" aria-hidden />
              Təsdiqlənib
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">
          {fmtDate(tour.startDatetime)} • {fmtTime(tour.startDatetime)}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-extrabold text-slate-900">{fmtAzn(tour.priceAzn)} <span className="text-xs font-medium text-slate-400">/ nəfər</span></span>
          {tour.totalSeats > 0 && !soldOut && (
            <span className="text-xs font-semibold text-green-700">{tour.availableSeats}/{tour.totalSeats} boş</span>
          )}
        </div>

        {/* Xəritə — toplanış nöqtəsi: 3-lü seçim (Google / Apple / OSM) */}
        {tour.lat != null && tour.lng != null && (
          <MapChooser
            target={{ lat: tour.lat, lng: tour.lng, name: tour.title }}
            label="Toplanış nöqtəsi — xəritədə"
          />
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link
            href={`/tur/${tour.id}`}
            className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
          >
            Profili tam bax
            <ArrowUpRight size={14} aria-hidden />
          </Link>
          <button
            onClick={() => setModal(true)}
            className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800"
          >
            Tətbiqdə aç
          </button>
        </div>
      </div>

      <AppOpenModal open={modal} onClose={() => setModal(false)} itemId={tour.id} itemType="tour" title={tour.title} />
    </article>
  );
}

export function VenueCard({ venue }: { venue: VenueCardData }) {
  const [modal, setModal] = useState(false);
  const scarce = venue.availableSeats > 0 && venue.availableSeats <= 4;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {venue.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={venue.coverUrl} alt={venue.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-orange-500 to-amber-400">
            <UtensilsCrossed size={40} strokeWidth={1.6} className="text-white/90" aria-hidden />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur">
          {venue.category} • {venue.city}
        </span>
        {venue.locationType && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-600 backdrop-blur">
            {VENUE_LOCATION_LABELS[venue.locationType] ?? venue.locationType}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-base font-bold leading-snug text-slate-900">{venue.name}</h3>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{venue.partnerName}</span>
          {venue.verified && (
            <span className="inline-flex items-center gap-0.5 text-green-700">
              <BadgeCheck size={13} strokeWidth={2} className="text-green-700" aria-hidden />
              Təsdiqlənib
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">İş saatları: {venue.openTime} – {venue.closeTime}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <Badge tone={venue.availableSeats > 0 ? "green" : "slate"}>
            {venue.availableSeats > 0 ? `${venue.availableSeats} boş yer` : "Hazırda dolu"}
          </Badge>
          {scarce && <Badge tone="orange">Az yer qaldı</Badge>}
        </div>

        {/* Xəritə konumu — 3-lü seçim (Google / Apple / OSM) */}
        {venue.lat != null && venue.lng != null && (
          <MapChooser
            target={{ lat: venue.lat, lng: venue.lng, name: venue.name }}
            label="Ünvan — xəritədə"
          />
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link
            href={`/mekan/${venue.id}`}
            className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
          >
            Profili tam bax
            <ArrowUpRight size={14} aria-hidden />
          </Link>
          <button
            onClick={() => setModal(true)}
            className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800"
          >
            Tətbiqdə aç
          </button>
        </div>
      </div>

      <AppOpenModal open={modal} onClose={() => setModal(false)} itemId={venue.id} itemType="venue" title={venue.name} />
    </article>
  );
}
