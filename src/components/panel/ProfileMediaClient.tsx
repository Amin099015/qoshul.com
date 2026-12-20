"use client";

// Profil və Media — Instagram tipli partnyor profili (Bölmə: /panel/profil)
// A) Canlı önizləmə başlığı: profil fotosu, ad, kateqoriya, təsdiq nişanı, bio, ünvan, statistika
// B) 3 tablı məzmun grid-i: Şəkillər, Reels (9:16), Tədbirlər
// C) Paket məntiqi: media endpoint-ləri Rust servisindədir; limitlər /api/media/state-dən gəlir.
// Demo hesablar (Nurgül Lounge / Xəzər Travel) PRO paketdədir — bütün funksiyalar açıqdır.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  BusFront,
  Camera,
  CalendarDays,
  Clapperboard,
  Grid3x3,
  ImagePlus,
  Link2,
  MapPin,
  Pencil,
  Play,
  Plus,
  Share2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Upload,
  Eye,
  Lock,
  Loader2,
} from "lucide-react";
import { Alert, Button, inputCls, Modal, StatusBadge } from "@/components/ui/kit";

// --- Tiplər ----------------------------------------------------------------

interface GalleryItem {
  id: string;
  src: string;
  caption: string;
  created_at: number;
}

interface Reel {
  id: string;
  video: string;
  mime: string;
  thumbnail: string | null;
  caption: string;
  link: string;
  views: number;
  created_at: number;
}

interface MediaState {
  profile: { photoUrl: string | null; bio: string };
  gallery: GalleryItem[];
  reels: Reel[];
  limits: { plan_code: string; tier: string; max_photos: number; can_reels: boolean };
}

interface PartnerInfo {
  name: string;
  type: "VENUE" | "TOUR";
  status: string;
  logoUrl: string | null;
  verifiedBadge: boolean;
  officeAddress: string | null;
  fleetCount: number | null;
  fleetDescription: string | null;
}

interface TourEvent {
  id: string;
  title: string;
  category: string;
  city: string;
  priceAzn: number;
  startDatetime: string;
  status: string;
  totalSeats: number;
  availableSeats: number;
  coverUrl: string | null;
}

interface VenueEvent {
  id: string;
  title: string;
  kind: string;
  startAt: string | null;
  status: string;
}

type Tab = "photos" | "reels" | "events";

// --- Köməkçi: şəkli kvadrat kəsim ------------------------------------------

async function squareCrop(file: File, maxPx = 512): Promise<Blob> {
  const img = document.createElement("img");
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("Şəkil oxuna bilmədi."));
      img.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const scale = Math.min(1, maxPx / side);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(side * scale);
    canvas.height = Math.round(side * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      Math.round((img.naturalWidth - side) / 2),
      Math.round((img.naturalHeight - side) / 2),
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height
    );
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function apiJson(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(path, init);
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* boş cavab */
  }
  return { ok: res.ok, status: res.status, data };
}

// --- Komponent --------------------------------------------------------------

export function ProfileMediaClient() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<{ tone: "success" | "error"; msg: string } | null>(null);

  const [partner, setPartner] = useState<PartnerInfo | null>(null);
  const [planCode, setPlanCode] = useState<string | null>(null);
  const [media, setMedia] = useState<MediaState | null>(null);
  const [referrals, setReferrals] = useState(0);
  const [tourEvents, setTourEvents] = useState<TourEvent[]>([]);
  const [venueEvents, setVenueEvents] = useState<VenueEvent[]>([]);
  const [venueAddress, setVenueAddress] = useState("");

  const [tab, setTab] = useState<Tab>("photos");

  // Bio redaktəsi
  const [bioEditing, setBioEditing] = useState(false);
  const [bioDraft, setBioDraft] = useState("");

  // Foto yükləmə
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Şəkil lightbox
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");

  // Reels modalları
  const [reelUploadOpen, setReelUploadOpen] = useState(false);
  const [reelPlayer, setReelPlayer] = useState<Reel | null>(null);
  const [reelEdit, setReelEdit] = useState<Reel | null>(null);
  const [reelBusy, setReelBusy] = useState(false);

  const showToast = (tone: "success" | "error", msg: string) => {
    setToast({ tone, msg });
    setTimeout(() => setToast(null), 3200);
  };

  const refreshMedia = useCallback(async () => {
    const r = await apiJson("/api/media/state");
    if (r.ok) {
      setMedia(r.data as MediaState);
      return true;
    }
    setLoadError(r.data?.error ?? "Media servisi əlçatmazdır.");
    return false;
  }, []);

  // --- İlkin yükləmə ---
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const dash = await apiJson("/api/partner/dashboard");
      if (cancelled) return;
      if (!dash.ok) {
        setLoadError(dash.data?.error ?? "Partnyor məlumatı alınmadı.");
        setLoading(false);
        return;
      }
      setPartner(dash.data.partner);
      setPlanCode(dash.data.subscription?.planCode ?? null);

      const mediaOk = await refreshMedia();
      if (!mediaOk) {
        setLoading(false);
        return;
      }

      // Statistika: yönləndirilən müştərilər
      const rez = await apiJson("/api/partner/reservations");
      if (!cancelled && Array.isArray(rez.data)) setReferrals(rez.data.length);

      // Tədbirlər + mövcud şəkillərin avtomatik köçürülməsi
      if (dash.data.partner.type === "TOUR") {
        const t = await apiJson("/api/partner/tours");
        if (!cancelled && t.ok) {
          setTourEvents(t.data.tours ?? []);
          if ((media?.gallery.length ?? 0) === 0) {
            const covers = (t.data.tours ?? []).map((x: TourEvent) => x.coverUrl).filter(Boolean);
            if (covers.length) {
              await apiJson("/api/media/gallery/import", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ urls: covers }),
              });
              await refreshMedia();
            }
          }
        }
      } else {
        const v = await apiJson("/api/partner/venue");
        if (!cancelled && Array.isArray(v.data)) {
          const allPhotos: string[] = [];
          for (const venue of v.data) {
            for (const p of venue.photos ?? []) allPhotos.push(p);
            for (const e of venue.events ?? []) setVenueEvents((prev) => [...prev, e]);
            if (!venueAddress && venue.address) setVenueAddress(venue.address);
          }
          if ((media?.gallery.length ?? 0) === 0 && allPhotos.length) {
            await apiJson("/api/media/gallery/import", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ urls: allPhotos.slice(0, 16) }),
            });
            await refreshMedia();
          }
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Profil fotosu ---
  async function onAvatarPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarBusy(true);
    try {
      const blob = await squareCrop(file, 512);
      const fd = new FormData();
      fd.append("photo", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      const r = await apiJson("/api/media/profile-photo", { method: "POST", body: fd });
      if (!r.ok) {
        showToast("error", r.data?.error ?? "Profil fotosu yüklənmədi.");
        return;
      }
      await refreshMedia();
      showToast("success", "Profil fotosu yeniləndi.");
    } catch {
      showToast("error", "Şəkil emalına bilmədi — JPG/PNG/WEBP seçin.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    const r = await apiJson("/api/media/profile-photo", { method: "DELETE" });
    setAvatarBusy(false);
    if (r.ok) {
      await refreshMedia();
      showToast("success", "Profil fotosu silindi.");
    } else showToast("error", r.data?.error ?? "Silinmədi.");
  }

  // --- Bio ---
  async function saveBio() {
    const r = await apiJson("/api/media/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bio: bioDraft }),
    });
    if (r.ok) {
      await refreshMedia();
      setBioEditing(false);
      showToast("success", "Bio saxlanıldı.");
    } else showToast("error", r.data?.error ?? "Bio saxlanılmadı.");
  }

  // --- Qalereya ---
  async function uploadGalleryFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (!list.length) {
      showToast("error", "Yalnız JPG, PNG və WEBP şəkillər.");
      return;
    }
    setGalleryBusy(true);
    try {
      for (const f of list) {
        const blob = await squareCrop(f, 1280);
        const fd = new FormData();
        fd.append("photo", new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }));
        const r = await apiJson("/api/media/gallery", { method: "POST", body: fd });
        if (!r.ok) {
          showToast("error", r.data?.error ?? "Şəkil yüklənmədi.");
          break;
        }
      }
      await refreshMedia();
      showToast("success", "Şəkil(lər) qalereyaya əlavə edildi.");
    } finally {
      setGalleryBusy(false);
    }
  }

  async function saveCaption(item: GalleryItem) {
    const r = await apiJson(`/api/media/gallery/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caption: captionDraft }),
    });
    if (r.ok) {
      await refreshMedia();
      setLightbox(null);
      showToast("success", "Təsvir yeniləndi.");
    } else showToast("error", r.data?.error ?? "Təsvir yenilənmədi.");
  }

  async function deleteGalleryItem(id: string) {
    const r = await apiJson(`/api/media/gallery/${id}`, { method: "DELETE" });
    if (r.ok) {
      await refreshMedia();
      setLightbox(null);
      showToast("success", "Şəkil silindi.");
    } else showToast("error", r.data?.error ?? "Silinmədi.");
  }

  async function moveGalleryItem(id: string, dir: -1 | 1) {
    if (!media) return;
    const ids = media.gallery.map((g) => g.id);
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const r = await apiJson("/api/media/gallery/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (r.ok) await refreshMedia();
  }

  // --- Reels ---
  async function openReelPlayer(reel: Reel) {
    setReelPlayer(reel);
    const r = await apiJson(`/api/media/reels/${reel.id}/view`, { method: "POST" });
    if (r.ok) {
      setMedia((m) => (m ? { ...m, reels: m.reels.map((x) => (x.id === reel.id ? { ...x, views: r.data.views } : x)) } : m));
    }
  }

  async function shareReel(reel: Reel) {
    const url = `${location.origin}${reel.video}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("success", "Reels linki kopyalandı — paylaşmağa hazırdır.");
    } catch {
      showToast("error", "Link kopyalana bilmədi: " + url);
    }
  }

  async function deleteReel(id: string) {
    if (!confirm("Bu Reels-i silmək istədiyinizə əminsiniz?")) return;
    const r = await apiJson(`/api/media/reels/${id}`, { method: "DELETE" });
    if (r.ok) {
      await refreshMedia();
      setReelPlayer(null);
      showToast("success", "Reels silindi.");
    } else showToast("error", r.data?.error ?? "Silinmədi.");
  }

  // --- Render ---

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="glass-strong rounded-3xl px-10 py-8 text-center">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-green-700" aria-hidden />
          <p className="text-sm font-semibold text-slate-700">Profil və media məlumatları yüklənir…</p>
        </div>
      </div>
    );
  }

  if (loadError && !media) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Alert tone="error">{loadError}</Alert>
        <p className="mt-4 text-center text-sm text-slate-600">
          Media servisi (Rust) işə salınmalıdır. Yenidən cəhd edin:
        </p>
        <div className="mt-4 flex justify-center">
          <Button onClick={() => location.reload()}>Yenidən cəhd et</Button>
        </div>
      </div>
    );
  }

  if (!partner || !media) return null;

  const totalViews = media.reels.reduce((a, r) => a + r.views, 0);
  const avatarSrc = media.profile.photoUrl ?? partner.logoUrl ?? null;
  const categoryLabel = partner.type === "TOUR" ? "Tur Şirkəti" : "Məkan • Restoran / Lounge";

  const stats = [
    { label: "Paylaşımlar", value: media.gallery.length },
    { label: "Reels / Video", value: media.reels.length },
    { label: "Baxış sayı", value: totalViews },
    { label: "Yönləndirilən müştərilər", value: referrals },
  ];

  const tabs: { id: Tab; label: string; icon: typeof Grid3x3 }[] = [
    { id: "photos", label: "Şəkillər", icon: Grid3x3 },
    { id: "reels", label: "Reels", icon: Clapperboard },
    { id: "events", label: "Tədbirlər", icon: CalendarDays },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-4 z-[60] max-w-sm">
          <Alert tone={toast.tone}>{toast.msg}</Alert>
        </div>
      )}

      {/* ===== A) Instagram tipli profil başlığı ===== */}
      <section className="glass-strong rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          {/* Profil fotosu — üzərinə kliklə yüklə/dəyiş */}
          <div className="group relative mx-auto sm:mx-0">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarBusy}
              className="relative block h-24 w-24 overflow-hidden rounded-full border-4 border-white shadow-lg transition hover:scale-[1.03] sm:h-28 sm:w-28"
              aria-label="Profil fotosunu dəyiş"
            >
              {avatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarSrc} alt="Profil fotosu" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green-600 to-orange-500 text-3xl font-extrabold text-white">
                  {partner.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/40 opacity-0 transition group-hover:opacity-100">
                <Camera size={22} className="text-white" aria-hidden />
              </span>
            </button>
            {avatarBusy && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
                <Loader2 size={22} className="animate-spin text-green-700" aria-hidden />
              </span>
            )}
            {media.profile.photoUrl && (
              <button
                type="button"
                onClick={removeAvatar}
                className="absolute -bottom-1 -right-1 rounded-full border-2 border-white bg-white p-1.5 text-slate-500 shadow-md hover:text-red-600"
                aria-label="Profil fotosunu sil"
                title="Profil fotosunu sil"
              >
                <Trash2 size={13} aria-hidden />
              </button>
            )}
            <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onAvatarPick} />
          </div>

          {/* Ad, təsdiq, kateqoriya, bio, ünvan */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{partner.name}</h1>
              {partner.verifiedBadge && (
                <span title="Təsdiqlənmiş partnyor" className="inline-flex">
                  <BadgeCheck size={22} className="text-green-600" aria-label="Təsdiqlənmiş" />
                </span>
              )}
              <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">{categoryLabel}</span>
              {partner.type === "TOUR" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                  <BusFront size={12} aria-hidden />
                  Nəqliyyat parkı: {partner.fleetCount ?? 0}
                </span>
              )}
              {planCode && (
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700">{planCode} paket</span>
              )}
            </div>

            {/* Bio */}
            <div className="mt-3">
              {bioEditing ? (
                <div className="space-y-2">
                  <textarea
                    className={`${inputCls} min-h-[70px] resize-y`}
                    maxLength={500}
                    placeholder="Qısa bio / təsvir — müştərilərə görünəcək"
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveBio}>Saxla</Button>
                    <Button size="sm" variant="secondary" onClick={() => setBioEditing(false)}>Ləğv et</Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-slate-600">
                  {media.profile.bio || <span className="text-slate-400">Bio hələ yazılmayıb — redaktə et</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setBioDraft(media.profile.bio);
                      setBioEditing(true);
                    }}
                    className="ml-2 inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-bold text-green-700 hover:bg-green-50"
                  >
                    <Pencil size={12} aria-hidden /> Redaktə
                  </button>
                </p>
              )}
            </div>

            {/* Ünvan / xəritə pini + tur şirkəti üçün ofis və park */}
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <MapPin size={13} className="shrink-0 text-orange-500" aria-hidden />
                <span className="truncate">
                  {partner.officeAddress ||
                    venueAddress ||
                    (partner.type === "TOUR" ? "Ofis ünvanı müraciət məlumatlarında saxlanılır" : "Ünvan məkan ayarlarında saxlanılır")}
                </span>
                {partner.type === "TOUR" && (
                  <span className="ml-1 shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">OFİS / BAŞLANGIÇ</span>
                )}
              </div>
              {partner.type === "TOUR" && partner.fleetDescription && (
                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <BusFront size={12} aria-hidden />
                  {partner.fleetDescription}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Statistika zolağı */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="glass rounded-2xl px-3 py-2.5 text-center">
              <div className="text-lg font-extrabold text-slate-900">{s.value}</div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== B) 3 tablı məzmun grid-i ===== */}
      <section className="glass-strong rounded-3xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-4 pt-3">
          <div className="flex">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-all border-b-2 ${
                  tab === t.id ? "border-green-600 text-green-700" : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <t.icon size={16} aria-hidden />
                {t.label}
              </button>
            ))}
          </div>
          {tab === "photos" && (
            <Button size="sm" loading={galleryBusy} onClick={() => galleryFileRef.current?.click()}>
              <Plus size={14} aria-hidden /> Şəkil yüklə
            </Button>
          )}
          {tab === "reels" && media.limits.can_reels && (
            <Button size="sm" variant="orange" onClick={() => setReelUploadOpen(true)}>
              <Plus size={14} aria-hidden /> Reels yüklə
            </Button>
          )}
        </div>

        {/* --- Tab 1: Şəkillər / Postlar --- */}
        {tab === "photos" && (
          <div className="p-4 sm:p-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.length) uploadGalleryFiles(e.dataTransfer.files);
              }}
              className={`mb-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                dragOver ? "border-green-600 bg-green-50" : "border-slate-300 bg-white/60"
              }`}
            >
              <ImagePlus size={26} className="mb-2 text-green-700" aria-hidden />
              <p className="text-sm font-semibold text-slate-700">Şəkilləri buraya sürüşdürün</p>
              <p className="mt-1 text-xs text-slate-500">
                JPG / PNG / WEBP • paket limiti: {media.limits.max_photos} şəkil • hazırda {media.gallery.length}
              </p>
              <Button size="sm" variant="secondary" className="mt-3" loading={galleryBusy} onClick={() => galleryFileRef.current?.click()}>
                <Upload size={14} aria-hidden /> Fayl seç
              </Button>
              <input
                ref={galleryFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) uploadGalleryFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {media.gallery.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">Hələ şəkil yoxdur — qalereyanızı yaratmağa başlayın.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                {media.gallery.map((g, i) => (
                  <div key={g.id} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.src} alt={g.caption || `Şəkil ${i + 1}`} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-900/0 transition group-hover:bg-slate-900/35">
                      <div className="translate-y-2 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setLightbox(g);
                            setCaptionDraft(g.caption);
                          }}
                          className="rounded-xl bg-white/95 p-2 text-slate-700 shadow-lg hover:text-green-700"
                          aria-label="Şəkli aç"
                          title="Aç / redaktə"
                        >
                          <Pencil size={15} aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveGalleryItem(g.id, -1)}
                          disabled={i === 0}
                          className="mx-0.5 rounded-xl bg-white/95 p-2 text-slate-700 shadow-lg hover:text-green-700 disabled:opacity-40"
                          aria-label="Əvvələ köçür"
                          title="Əvvələ köçür"
                        >
                          <ArrowLeft size={15} aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveGalleryItem(g.id, 1)}
                          disabled={i === media.gallery.length - 1}
                          className="rounded-xl bg-white/95 p-2 text-slate-700 shadow-lg hover:text-green-700 disabled:opacity-40"
                          aria-label="Sonrakı köçür"
                          title="Sonrakı köçür"
                        >
                          <ArrowRight size={15} aria-hidden />
                        </button>
                      </div>
                    </div>
                    {g.caption && (
                      <div className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-slate-900/70 to-transparent px-2 py-1 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                        {g.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- Tab 2: Reels / Videolar (9:16) --- */}
        {tab === "reels" && (
          <div className="p-4 sm:p-6">
            {!media.limits.can_reels ? (
              <div className="mx-auto max-w-md py-10 text-center">
                <Lock size={30} className="mx-auto mb-3 text-orange-500" aria-hidden />
                <h3 className="text-base font-bold text-slate-900">Reels funksiyası paketə bağlıdır</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Reels (şaquli videolar) Plus və Pro paketlərində açıqdır. Paketinizi yüksəltərək partnyor profilinə
                  video məzmun əlavə edin.
                </p>
                <a href="/panel/abunelik" className="mt-4 inline-block">
                  <Button variant="orange">Paketi yüksəlt</Button>
                </a>
              </div>
            ) : media.reels.length === 0 ? (
              <div className="py-10 text-center">
                <Clapperboard size={30} className="mx-auto mb-3 text-slate-400" aria-hidden />
                <p className="text-sm text-slate-500">Hələ Reels yoxdur — ilk şaquli videonuzu yükləyin.</p>
                <Button variant="orange" size="sm" className="mt-4" onClick={() => setReelUploadOpen(true)}>
                  <Plus size={14} aria-hidden /> Reels yüklə
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {media.reels.map((r) => (
                  <div key={r.id} className="group relative aspect-[9/16] overflow-hidden rounded-2xl bg-slate-900">
                    {r.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.thumbnail} alt={r.caption || "Reels"} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green-700 via-slate-800 to-orange-600">
                        <Clapperboard size={26} className="text-white/70" aria-hidden />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => openReelPlayer(r)}
                      className="absolute inset-0 flex items-center justify-center"
                      aria-label="Reels-i oynat"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-lg transition group-hover:scale-110">
                        <Play size={18} className="ml-0.5 text-slate-900" fill="currentColor" aria-hidden />
                      </span>
                    </button>
                    <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-slate-900/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Eye size={11} aria-hidden /> {r.views}
                    </div>
                    <div className="absolute inset-x-2 bottom-2 flex justify-center gap-1.5 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setReelEdit(r)}
                        className="rounded-xl bg-white/95 p-2 text-slate-700 shadow-lg hover:text-green-700"
                        aria-label="Redaktə et"
                        title="Redaktə et"
                      >
                        <Pencil size={14} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => shareReel(r)}
                        className="rounded-xl bg-white/95 p-2 text-slate-700 shadow-lg hover:text-green-700"
                        aria-label="Paylaş"
                        title="Paylaş (linki kopyala)"
                      >
                        <Share2 size={14} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReel(r.id)}
                        className="rounded-xl bg-white/95 p-2 text-slate-700 shadow-lg hover:text-red-600"
                        aria-label="Sil"
                        title="Sil"
                      >
                        <Trash2 size={14} aria-hidden />
                      </button>
                    </div>
                    {r.caption && (
                      <div className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-slate-900/80 to-transparent px-2 pb-1.5 pt-6 text-[11px] font-medium text-white">
                        {r.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- Tab 3: Tədbirlər / Elanlar --- */}
        {tab === "events" && (
          <div className="p-4 sm:p-6">
            {partner.type === "TOUR" ? (
              tourEvents.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">Aktiv tur yoxdur.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {tourEvents.map((t) => (
                    <div key={t.id} className="glass flex items-center gap-4 rounded-2xl p-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {t.coverUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.coverUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green-600 to-orange-500 text-xs font-bold text-white">
                            {t.category.slice(0, 6)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{t.title}</p>
                        <p className="text-xs text-slate-500">
                          {t.city} • {t.priceAzn} ₼ • {new Date(t.startDatetime).toLocaleDateString("az")}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <StatusBadge status={t.status} label={t.status === "PUBLISHED" ? "Yayında" : t.status === "DRAFT" ? "Qaralama" : t.status} />
                          <span className="text-[11px] font-medium text-slate-500">
                            {t.availableSeats}/{t.totalSeats} yer
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : venueEvents.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">Aktiv elan, kampaniya və tədbir yoxdur.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {venueEvents.map((e) => (
                  <div key={e.id} className="glass flex items-center gap-3 rounded-2xl p-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                      <CalendarDays size={20} aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{e.title}</p>
                      <p className="text-xs text-slate-500">
                        {e.kind === "CAMPAIGN" ? "Kampaniya" : "Tədbir / Elan"}
                        {e.startAt ? ` • ${new Date(e.startAt).toLocaleDateString("az")}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={e.status} label={e.status === "PUBLISHED" ? "Yayında" : e.status === "DRAFT" ? "Qaralama" : e.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ===== Şəkil lightbox (redaktə + sil) ===== */}
      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title="Şəkil təfsiri" >
        {lightbox && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lightbox.src} alt={lightbox.caption || "Şəkil"} className="max-h-[45vh] w-full object-contain" />
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Başlıq / təsvir</span>
              <textarea className={`${inputCls} min-h-[60px] resize-y`} maxLength={300} value={captionDraft} onChange={(e) => setCaptionDraft(e.target.value)} placeholder="Şəkil haqqında qısa təsvir" />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button size="sm" onClick={() => saveCaption(lightbox)}>Saxla</Button>
              <Button size="sm" variant="danger" onClick={() => deleteGalleryItem(lightbox.id)}>
                <Trash2 size={14} aria-hidden /> Şəkli sil
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ===== Reels yükləmə modalı ===== */}
      <ReelUploadModal
        open={reelUploadOpen}
        onClose={() => setReelUploadOpen(false)}
        busy={reelBusy}
        setBusy={setReelBusy}
        onDone={async () => {
          setReelUploadOpen(false);
          await refreshMedia();
          setTab("reels");
          showToast("success", "Reels yükləndi.");
        }}
        showToast={showToast}
      />

      {/* ===== Reels pleyer (şaquli) ===== */}
      <Modal open={!!reelPlayer} onClose={() => setReelPlayer(null)} title={reelPlayer?.caption || "Reels"}>
        {reelPlayer && (
          <div className="space-y-3">
            <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl bg-slate-900">
              {reelPlayer.mime === "text/uri-list" ? (
                <iframe
                  src={reelPlayer.video}
                  className="aspect-[9/16] w-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  title={reelPlayer.caption || "Reels"}
                />
              ) : (
                <video
                  src={reelPlayer.video}
                  className="aspect-[9/16] w-full object-contain"
                  controls
                  autoPlay
                  playsInline
                />
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <Eye size={13} aria-hidden /> {reelPlayer.views} baxış
              </span>
              {reelPlayer.link && (
                <a
                  href={reelPlayer.link.startsWith("/") ? reelPlayer.link : "#"}
                  className="flex items-center gap-1 font-bold text-green-700 hover:underline"
                  target={reelPlayer.link.startsWith("/") ? "_blank" : undefined}
                  rel="noreferrer"
                >
                  <Link2 size={13} aria-hidden /> Əlaqəli keçid
                </a>
              )}
            </div>
            <div className="flex justify-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => shareReel(reelPlayer)}>
                <Share2 size={14} aria-hidden /> Paylaş
              </Button>
              <Button size="sm" variant="secondary" onClick={() => { setReelEdit(reelPlayer); setReelPlayer(null); }}>
                <Pencil size={14} aria-hidden /> Redaktə
              </Button>
              <Button size="sm" variant="danger" onClick={() => deleteReel(reelPlayer.id)}>
                <Trash2 size={14} aria-hidden /> Sil
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ===== Reels redaktə modalı ===== */}
      <ReelEditModal
        reel={reelEdit}
        onClose={() => setReelEdit(null)}
        busy={reelBusy}
        setBusy={setReelBusy}
        onDone={async () => {
          setReelEdit(null);
          await refreshMedia();
          showToast("success", "Reels yeniləndi.");
        }}
        showToast={showToast}
      />
    </div>
  );
}

// --- Reels yükləmə modalı ----------------------------------------------------
// İki üsul: [ Video fayl yüklə ] (cihazdan/qalereyadan, drag&drop, progress) | [ Link əlavə et ]

function ReelUploadModal({
  open, onClose, busy, setBusy, onDone, showToast,
}: {
  open: boolean;
  onClose: () => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
  onDone: () => void | Promise<void>;
  showToast: (tone: "success" | "error", msg: string) => void;
}) {
  const [mode, setMode] = useState<"file" | "link">("file");
  const [video, setVideo] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [thumb, setThumb] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    if (open) {
      setMode("file");
      setVideo(null);
      setVideoUrl("");
      setDragOver(false);
      setProgress(0);
      setThumb(null);
      setCaption("");
      setLink("");
    }
  }, [open]);

  function pickFile(f: File | null) {
    if (!f) return;
    if (!/video\/(mp4|webm|quicktime)$/i.test(f.type)) {
      showToast("error", "Yalnız MP4, WEBM və MOV videoları qəbul olunur.");
      return;
    }
    if (f.size > 32 * 1024 * 1024) {
      showToast("error", `Fayl ölçüsü limitdən böyükdür (${(f.size / 1048576).toFixed(1)} MB > 32 MB).`);
      return;
    }
    setVideo(f);
  }

  async function submit() {
    if (mode === "file" && !video) {
      showToast("error", "Video faylı seçin (MP4 / WEBM / MOV).");
      return;
    }
    if (mode === "link" && !videoUrl.trim()) {
      showToast("error", "Video linkini yazın (https://…).");
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      if (mode === "file" && video) {
        // Progress bar ilə yükləmə (XHR — fetch upload progress dəstəkləmir)
        await new Promise<void>((resolve, reject) => {
          const fd = new FormData();
          fd.append("video", video);
          if (thumb) fd.append("thumbnail", thumb);
          fd.append("caption", caption);
          fd.append("link", link);
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/media/reels");
          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else {
              try {
                const d = JSON.parse(xhr.responseText);
                reject(new Error(d.error ?? "Reels yüklənmədi."));
              } catch {
                reject(new Error("Reels yüklənmədi."));
              }
            }
          };
          xhr.onerror = () => reject(new Error("Şəbəkə xətası — yenidən cəhd edin."));
          xhr.send(fd);
        });
      } else {
        const res = await fetch("/api/media/reels", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceUrl: videoUrl.trim(), caption, link }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          showToast("error", data?.error ?? "Reels yüklənmədi.");
          return;
        }
      }
      await onDone();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Reels yüklənmədi.");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title="Yeni Reels (şaquli video)" wide>
      <div className="space-y-4">
        {/* Üsul seçimi: fayl | link */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "file"}
            onClick={() => setMode("file")}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${mode === "file" ? "bg-white text-green-700 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-700"}`}
          >
            <Upload size={15} aria-hidden /> Video fayl yüklə
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "link"}
            onClick={() => setMode("link")}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${mode === "link" ? "bg-white text-green-700 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-700"}`}
          >
            <Link2 size={15} aria-hidden /> Link əlavə et
          </button>
        </div>

        {mode === "file" ? (
          <>
            {/* Drag & drop + cihazdan seçmə */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                pickFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${dragOver ? "border-green-600 bg-green-50" : "border-slate-300 bg-white/60"}`}
            >
              <Clapperboard size={28} className="mb-2 text-green-700" aria-hidden />
              <p className="text-sm font-semibold text-slate-700">Videonu buraya sürüşdürün</p>
              <p className="mt-1 text-xs text-slate-500">MP4 / WEBM / MOV • 9:16 • maks. 32 MB</p>
              <label className="mt-3 cursor-pointer">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-green-800">
                  <Upload size={13} aria-hidden /> Cihazdan / qalereyadan seç
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            {/* Önizləmə (Play/Pause) + fayl ölçüsü */}
            {video && (
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="relative w-24 overflow-hidden rounded-xl bg-slate-900">
                  <video
                    src={URL.createObjectURL(video)}
                    className="aspect-[9/16] w-full object-cover"
                    muted
                    playsInline
                    controls
                    preload="metadata"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{video.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{(video.size / 1048576).toFixed(1)} MB • {video.type}</p>
                  <button
                    type="button"
                    onClick={() => setVideo(null)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
                  >
                    <Trash2 size={12} aria-hidden /> Sil
                  </button>
                </div>
              </div>
            )}

            {/* Yükləmə progress */}
            {busy && progress > 0 && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>Yüklənir…</span>
                  <span>{progress}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-green-600 to-orange-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
          </>
        ) : (
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Video linki (YouTube / Instagram / URL)</span>
            <input
              className={inputCls}
              placeholder="https://…"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
            />
            <span className="mt-1 block text-xs text-slate-500">Link paneldə saxlanılır və tətbiqə ötürülür.</span>
          </label>
        )}

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Qapaq şəkli (iştirakçı seçim)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={`${inputCls} file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white`}
            onChange={(e) => setThumb(e.target.files?.[0] ?? null)}
          />
          <span className="mt-1 block text-xs text-slate-500">Seçməsəniz, avtomatik qradiyent qapaq istifadə olunur.</span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Qısa açıqlama (caption)</span>
          <input className={inputCls} maxLength={300} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="məs. Xınalıq turundan qısa görüntü" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Əlaqəli tur / tədbir / kampaniya keçidi</span>
          <input className={inputCls} maxLength={300} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/turlar/… və ya https://…" />
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Ləğv et</Button>
          <Button onClick={submit} loading={busy}>
            <Upload size={14} aria-hidden /> Yüklə
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// --- Reels redaktə modalı -----------------------------------------------------

function ReelEditModal({
  reel, onClose, busy, setBusy, onDone, showToast,
}: {
  reel: Reel | null;
  onClose: () => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
  onDone: () => void | Promise<void>;
  showToast: (tone: "success" | "error", msg: string) => void;
}) {
  const [caption, setCaption] = useState("");
  const [link, setLink] = useState("");
  const [thumb, setThumb] = useState<File | null>(null);

  useEffect(() => {
    if (reel) {
      setCaption(reel.caption);
      setLink(reel.link);
      setThumb(null);
    }
  }, [reel]);

  async function submit() {
    if (!reel) return;
    setBusy(true);
    try {
      const r1 = await fetch(`/api/media/reels/${reel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption, link }),
      });
      if (!r1.ok) {
        const d = await r1.json().catch(() => null);
        showToast("error", d?.error ?? "Redaktə alınmadı.");
        return;
      }
      if (thumb) {
        const fd = new FormData();
        fd.append("thumbnail", thumb);
        const r2 = await fetch(`/api/media/reels/${reel.id}/thumbnail`, { method: "POST", body: fd });
        if (!r2.ok) {
          const d = await r2.json().catch(() => null);
          showToast("error", d?.error ?? "Qapaq şəkli yenilənmədi.");
          return;
        }
      }
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!reel} onClose={busy ? () => {} : onClose} title="Reels redaktəsi">
      {reel && (
        <div className="space-y-4">
          <div className="mx-auto w-28 overflow-hidden rounded-xl bg-slate-900">
            {reel.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={reel.thumbnail} alt="" className="aspect-[9/16] w-full object-cover" />
            ) : (
              <div className="flex aspect-[9/16] items-center justify-center bg-gradient-to-br from-green-700 to-orange-600">
                <Clapperboard size={20} className="text-white/70" aria-hidden />
              </div>
            )}
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Qısa açıqlama</span>
            <input className={inputCls} maxLength={300} value={caption} onChange={(e) => setCaption(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Əlaqəli keçid</span>
            <input className={inputCls} maxLength={300} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/turlar/… və ya https://…" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Qapaq şəklini dəyiş</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className={`${inputCls} file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white`}
              onChange={(e) => setThumb(e.target.files?.[0] ?? null)}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={busy}>Ləğv et</Button>
            <Button onClick={submit} loading={busy}>Saxla</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
