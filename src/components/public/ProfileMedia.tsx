"use client";

// Tam ictimai profil səhifələrinin media bölmələri (/mekan/[id], /tur/[id]).
// Şəkil qalereyası — tam ölçüdə açılan lightbox; Reels — 9:16 pleyer modalı.
// Admin panelin «Profil və Media» bölməsində paylaşdıqları burada əks olunur.
import { useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Link2, Play, X } from "lucide-react";
import { Modal } from "@/components/ui/kit";

export interface GalleryPhoto {
  id: string;
  src: string;
  caption: string;
}

export interface ReelItem {
  id: string;
  video: string;
  mime: string;
  thumbnail: string | null;
  caption: string;
  link: string;
  views: number;
}

// ---------- Şəkillər / Postlar — lightbox ilə ----------

export function PhotoGalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  if (photos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-400">
        Hələ şəkil paylaşılmayıb.
      </div>
    );
  }
  const open = lightbox != null && photos[lightbox] != null;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setLightbox(i)}
            className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
            aria-label={`Şəkli tam aç: ${p.caption || `Şəkil ${i + 1}`}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.caption || `Şəkil ${i + 1}`} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
            {p.caption && (
              <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-slate-900/70 to-transparent px-3 py-2 text-left text-[11px] font-semibold text-white">
                {p.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Lightbox — tam ölçü, oxlarla naviqasiya */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4" role="dialog" aria-modal="true">
          <button onClick={() => setLightbox(null)} className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20" aria-label="Bağla">
            <X size={20} aria-hidden />
          </button>
          {photos.length > 1 && (
            <>
              <button
                onClick={() => setLightbox((i) => i == null ? null : (i - 1 + photos.length) % photos.length)}
                className="absolute left-3 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:left-6"
                aria-label="Əvvəlki şəkil"
              >
                <ChevronLeft size={22} aria-hidden />
              </button>
              <button
                onClick={() => setLightbox((i) => i == null ? null : (i + 1) % photos.length)}
                className="absolute right-3 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:right-6"
                aria-label="Növbəti şəkil"
              >
                <ChevronRight size={22} aria-hidden />
              </button>
            </>
          )}
          <figure className="max-h-[86vh] max-w-4xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[lightbox!].src} alt={photos[lightbox!].caption || "Şəkil"} className="max-h-[78vh] rounded-2xl object-contain shadow-2xl" />
            <figcaption className="mt-3 text-center text-sm font-semibold text-white/80">
              {photos[lightbox!].caption && <span>{photos[lightbox!].caption} · </span>}
              <span className="text-white/50">{lightbox! + 1} / {photos.length}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}

// ---------- Reels / Videolar — 9:16 pleyer modalı ilə ----------

export function ReelsGrid({ reels }: { reels: ReelItem[] }) {
  const [player, setPlayer] = useState<ReelItem | null>(null);
  if (reels.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-400">
        Hələ Reels paylaşmayıb.
      </div>
    );
  }
  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {reels.map((r) => (
          <button
            key={r.id}
            onClick={() => setPlayer(r)}
            className="group relative aspect-[9/16] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900"
            aria-label={`Reels-i aç: ${r.caption || "video"}`}
          >
            {r.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.thumbnail} alt={r.caption || "Reels"} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green-800 via-slate-800 to-slate-900">
                <Play size={30} className="text-white/70" aria-hidden />
              </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                <Play size={20} className="text-white" aria-hidden />
              </span>
            </span>
            {r.caption && (
              <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-slate-950/80 to-transparent px-3 pb-2.5 pt-8 text-left text-[11px] font-semibold leading-snug text-white">
                {r.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Reels pleyer — 9:16, klikləyib izlənir */}
      <Modal open={!!player} onClose={() => setPlayer(null)} title={player?.caption || "Reels"}>
        {player && (
          <div className="space-y-3">
            <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl bg-slate-900">
              {player.mime === "text/uri-list" ? (
                <iframe
                  src={player.video}
                  className="aspect-[9/16] w-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  title={player.caption || "Reels"}
                />
              ) : (
                <video
                  src={player.video}
                  className="aspect-[9/16] w-full object-contain"
                  controls
                  autoPlay
                  playsInline
                />
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <Eye size={13} aria-hidden /> {player.views} baxış
              </span>
              {player.link && (
                <a
                  href={player.link.startsWith("/") ? player.link : "#"}
                  className="flex items-center gap-1 font-bold text-green-700 hover:underline"
                  target={player.link.startsWith("/") ? "_blank" : undefined}
                  rel="noreferrer"
                >
                  <Link2 size={13} aria-hidden /> Əlaqəli keçid
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
