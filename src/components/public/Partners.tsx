"use client";

// Qoshul — Partnyor vitrin kartları (ictimai profil).
// QAYDA (dəqiq): kartda YALNIZ qeydiyyat formasında topladığımız real sahələr var:
//   Məkanlar: şəkillər, ad, kateqoriya/alt-kateqoriya, xəritə konumu/ünvan, tutum
//   (nəfər/masa), sahə (m²), iş saatları, orta hesab (₼/₼₼/₼₼₼), seçilmiş
//   xüsusiyyətlər (16 teq).
//   Tur şirkətləri: ad, kateqoriya, ofis/başlanğıc nöqtəsi (ünvan + xəritə),
//   park həcmi, aktiv turlar və boş yer sayı.
// İşçi/komanda profilləri burada YOXDUR.
import { useState } from "react";
import { Check, MapPin, Phone } from "lucide-react";

// ---------- növlər ----------

export interface PartnerProfileData {
  id: string;
  name: string;
  type: "TOUR" | "VENUE";
  logoUrl: string | null;
  verified: boolean;
  since: string;
  category: string;
  subcategory: string | null;
  address: string | null;
  phone: string | null;
  // xəritə konumu (qeydiyyatda xəritədən seçilir)
  lat: number | null;
  lng: number | null;
  locationType: string | null;
  capacity: number | null;
  tables: number | null;
  areaSqm: number | null;
  openTime: string | null;
  closeTime: string | null;
  amenities: string[];
  photos: string[];
  fleetDescription: string | null;
  stats: { activeTours: number; availableSeats: number; venues: number };
}

// ---------- köməkçilər ----------

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? "").join("").toUpperCase();
}

const LOCATION_LABELS: Record<string, string> = {
  INDOOR: "Qapalı məkan",
  OUTDOOR: "Açıq hava",
  BOTH: "Hər ikisi",
  SEASONAL: "Mövsümi",
};

function locationLabel(t: string | null): string | null {
  if (!t) return null;
  return LOCATION_LABELS[t] ?? t;
}

function fmtTime(t: string | null): string | null {
  if (!t) return null;
  return t.slice(0, 5);
}

export function typeLabel(type: "TOUR" | "VENUE"): string {
  return type === "TOUR" ? "Tur şirkəti" : "Məkan";
}

function osmUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

// ---------- Partnyor profil kartı ----------

export function PartnerProfileCard({ partner }: { partner: PartnerProfileData }) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const photos = partner.photos.slice(0, 6);
  const location = locationLabel(partner.locationType);
  const isVenue = partner.type === "VENUE";
  const mapLink = partner.lat != null && partner.lng != null ? osmUrl(partner.lat, partner.lng) : null;
  const hours = fmtTime(partner.openTime) && fmtTime(partner.closeTime)
    ? `${fmtTime(partner.openTime)}–${fmtTime(partner.closeTime)}`
    : null;

  return (
    <article className="glass-hover glass group flex flex-col overflow-hidden rounded-[1.75rem]">
      {/* Şəkil vitrini — qeydiyyatda yüklənən şəkillər */}
      <div className="relative h-44 overflow-hidden rounded-t-[1.75rem] bg-gradient-to-br from-slate-100 to-slate-50">
        {photos.length > 0 ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[photoIdx]}
              alt={`${partner.name} — şəkil ${photoIdx + 1}`}
              className="h-full w-full object-cover transition-opacity duration-500 group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-700"
              loading="lazy"
            />
            {photos.length > 1 && (
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPhotoIdx(i)}
                    aria-label={`Şəkil ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === photoIdx ? "w-6 bg-white shadow" : "w-1.5 bg-white/60 hover:bg-white"}`}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(21,128,61,0.10),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(249,115,22,0.10),transparent_55%)]">
            <span className="font-display text-3xl font-extrabold text-slate-300">{initialsOf(partner.name)}</span>
          </div>
        )}
        {/* Loqo çipi — şəkilin üstündə üzən */}
        <span className="glass-strong absolute left-4 top-4 flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl">
          {partner.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={partner.logoUrl} alt={`${partner.name} loqosu`} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="font-display text-sm font-extrabold text-slate-500">{initialsOf(partner.name)}</span>
          )}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-6">
        {/* Ad + təsdiq */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-extrabold leading-tight text-slate-900">{partner.name}</h3>
            {partner.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[11px] font-bold text-green-700 ring-1 ring-green-500/25">
                <Check size={11} strokeWidth={3} className="text-green-600" aria-hidden />
                Təsdiqlənib
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
              isVenue ? "bg-orange-500/10 text-orange-600 ring-orange-500/20" : "bg-green-500/10 text-green-700 ring-green-500/20"
            }`}>
              {typeLabel(partner.type)}
            </span>
            <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-white/80">{partner.category}</span>
            {partner.subcategory && (
              <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-white/80">{partner.subcategory}</span>
            )}
            {location && (
              <span title="Yerləşmə növü" className="rounded-full bg-slate-900/5 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">{location}</span>
            )}
          </div>
        </div>

        {/* Xəritə konumu / ünvan — OpenStreetMap pin linki */}
        {partner.address && (
          (mapLink ? (
            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="group/map flex w-fit items-start gap-1.5 text-xs leading-relaxed text-slate-500 transition hover:text-green-700"
              title="OpenStreetMap-də xəritə pinini aç"
            >
              <MapPin size={13} strokeWidth={2} className="mt-0.5 shrink-0 text-orange-500 transition-transform duration-300 group-hover/map:-translate-y-0.5" aria-hidden />
              {partner.address} · <span className="font-semibold text-green-700 underline underline-offset-2">xəritədə</span>
            </a>
          ) : (
            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
              <MapPin size={13} strokeWidth={2} className="mt-0.5 shrink-0 text-orange-500" aria-hidden />
              {partner.address}
            </p>
          ))
        )}

        {/* Qeydiyyat məlumatları — yalnız real sahələr */}
        {isVenue ? (
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/50 py-2.5 ring-1 ring-white/80 sm:grid-cols-4">
            <div className="px-2.5 text-center">
              <div className="font-display text-base font-extrabold text-slate-900">{partner.capacity ?? "—"}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Tutum (nəfər)</div>
            </div>
            <div className="px-2.5 text-center">
              <div className="font-display text-base font-extrabold text-slate-900">{partner.tables ?? "—"}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Masa</div>
            </div>
            <div className="px-2.5 text-center">
              <div className="font-display text-base font-extrabold text-slate-900">{hours ?? "—"}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">İş saatı</div>
            </div>
            <div className="px-2.5 text-center">
              <div className="font-display text-base font-extrabold text-slate-900">{partner.areaSqm ? `${Math.round(partner.areaSqm)} m²` : "—"}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Sahə</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 divide-x divide-white/80 rounded-2xl bg-white/50 py-2.5 ring-1 ring-white/80">
            <div className="px-3 text-center">
              <div className="font-display text-lg font-extrabold text-slate-900">{partner.stats.activeTours}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Aktiv tur</div>
            </div>
            <div className="px-3 text-center">
              <div className="font-display text-lg font-extrabold text-slate-900">{partner.stats.availableSeats}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Boş yer</div>
            </div>
            <div className="px-3 text-center">
              <div className="font-display text-lg font-extrabold text-slate-900">{new Date(partner.since).getFullYear()}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Qoshuldan</div>
            </div>
          </div>
        )}

        {/* Park həcmi / nəqliyyat sayı (tur şirkətləri) */}
        {partner.fleetDescription && !isVenue && (
          <p className="rounded-2xl bg-white/50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500 ring-1 ring-white/80">
            <span className="font-bold text-slate-600">Park:</span> {partner.fleetDescription}
          </p>
        )}

        {/* Telefon */}
        {partner.phone && (
          <a href={`tel:${partner.phone.replace(/[\s()-]/g, "")}`} className="flex w-fit items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-green-700">
            <Phone size={13} strokeWidth={2} className="text-green-600" aria-hidden />
            {partner.phone}
          </a>
        )}

        {/* Seçilmiş xüsusiyyətlər — qeydiyyatdakı 16 teq */}
        {partner.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {partner.amenities.slice(0, 8).map((a) => (
              <span key={a} className="rounded-full bg-white/70 px-2.5 py-1 text-[10.5px] font-medium text-slate-500 ring-1 ring-white/90 transition-colors duration-300 hover:bg-green-50 hover:text-green-700">{a}</span>
            ))}
            {partner.amenities.length > 8 && (
              <span className="rounded-full bg-white/70 px-2.5 py-1 text-[10.5px] font-bold text-slate-400 ring-1 ring-white/90" title={partner.amenities.slice(8).join(", ")}>
                +{partner.amenities.length - 8}
              </span>
            )}
          </div>
        )}

        {/* Aşağı zolaq */}
        <div className="mt-auto flex items-center justify-between border-t border-white/80 pt-4">
          <p className="text-[11px] font-medium text-slate-400">Qoshulda {new Date(partner.since).getFullYear()}-cü ildən</p>
          <span className="text-[11px] font-bold text-green-700 opacity-0 transition-all duration-300 group-hover:opacity-100">
            Profili tam bax →
          </span>
        </div>
      </div>
    </article>
  );
}

// ---------- Boş vəziyyət ----------

export function PartnersEmpty() {
  return (
    <div className="glass rounded-[1.75rem] px-8 py-16 text-center">
      <p className="font-display text-lg font-bold text-slate-700">Partnyorlar təsdiqləndikcə burada görünəcək</p>
      <p className="mt-2 text-sm text-slate-500">İlk məkan və tur şirkəti müraciəti gözləyir.</p>
    </div>
  );
}
