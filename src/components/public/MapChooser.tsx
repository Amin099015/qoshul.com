"use client";

// Xəritə seçimi menyusu — 3-lü modal (Google Maps + Apple Maps + OpenStreetMap).
// Konum linkinə/ünvana klikləyəndə birbaşa yalnız OpenStreetMap açılmır: əvəzinə
// bu şüşə effektli (Liquid Glass) modal açılır və istifadəçi öz xəritəsini seçir.
// Hər link yeni tabda (target=_blank rel=noopener noreferrer) açılır.
import { useState } from "react";
import { Apple, ExternalLink, MapPin, Navigation } from "lucide-react";
import { Modal } from "@/components/ui/kit";

export interface MapTarget {
  lat: number;
  lng: number;
  name: string;
}

export function mapLinksFor({ lat, lng, name }: MapTarget) {
  return [
    {
      key: "google",
      title: "Google Maps",
      subtitle: "google.com/maps",
      url: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
    },
    {
      key: "apple",
      title: "Apple Maps",
      subtitle: "maps.apple.com",
      url: `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(name)}`,
    },
    {
      key: "osm",
      title: "OpenStreetMap",
      subtitle: "openstreetmap.org",
      url: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
    },
  ];
}

const LINK_ICONS: Record<string, typeof Navigation> = {
  google: Navigation,
  apple: Apple,
  osm: MapPin,
};

export function MapChooser({
  target,
  label,
  children,
}: {
  target: MapTarget;
  label?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const links = mapLinksFor(target);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Xəritədə aç — Google Maps, Apple Maps və ya OpenStreetMap seçin"
        className={children ? "contents" : undefined}
      >
        {children ?? (
          <span className="inline-flex w-fit items-start gap-1.5 text-xs leading-relaxed text-slate-500 transition hover:text-green-700">
            <MapPin size={13} strokeWidth={2} className="mt-0.5 shrink-0 text-orange-500" aria-hidden />
            {label ?? target.name}
            <span className="font-semibold text-green-700 underline underline-offset-2">xəritədə</span>
          </span>
        )}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Xəritədə aç">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            <strong className="text-slate-900">{target.name}</strong> — konumunu hansı xəritədə açmaq istəyirsiniz?
          </p>
          <div className="space-y-2">
            {links.map((l) => {
              const Icon = LINK_ICONS[l.key];
              return (
                <a
                  key={l.key}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-green-300 hover:bg-green-50/60"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-500/10 text-green-700 ring-1 ring-green-500/20">
                      <Icon size={16} aria-hidden />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-slate-800 group-hover:text-green-700">{l.title}</span>
                      <span className="block text-[11px] text-slate-400">{l.subtitle}</span>
                    </span>
                  </span>
                  <ExternalLink size={14} className="shrink-0 text-slate-300 transition group-hover:text-green-700" aria-hidden />
                </a>
              );
            })}
          </div>
          <p className="text-center text-[11px] text-slate-400">
            Hər xəritə yeni tabda açılır — {target.lat.toFixed(5)}, {target.lng.toFixed(5)}.
          </p>
        </div>
      </Modal>
    </>
  );
}
