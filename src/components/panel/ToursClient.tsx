"use client";

// Tur & Avtobus İdarəetməsi — /panel/turlar (Bölmə 7.2)
// Tur yaratma formu + siyahı + oturacaq xəritəsi görünüşü.
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BusFront, CalendarDays, Flag, MapPin, Route, Undo2, Users, X } from "lucide-react";
import { Button, Alert, inputCls, Modal, Badge, StatusBadge } from "@/components/ui/kit";
import { SeatMap } from "./SeatMap";
import { DepositSettingsCard } from "./DepositSettingsCard";
import { TOUR_CATEGORIES, CITIES, STATUS_LABELS } from "@/lib/constants";
import { fmtAzn, fmtDateTime } from "@/lib/utils";

interface TourRow {
  id: string; title: string; category: string; city: string; priceAzn: number;
  startDatetime: string; endDatetime: string; status: string;
  busName: string | null; totalSeats: number; availableSeats: number; bookedSeats: number; blockedSeats: number;
  startAddress: string | null; destination: string | null;
  timeline: { title: string; time?: string }[];
}
interface BusLayoutRow { id: string; name: string; totalSeats: number }

const emptyForm = {
  title: "", category: "", city: "", description: "", priceAzn: "",
  startDate: "", startTime: "", endDate: "", endTime: "",
  startAddress: "", destination: "", included: "", excluded: "",
  busLayoutId: "", publish: true,
};

function RouteLine({
  start,
  stops,
  destination,
  returnTo,
}: {
  start: string;
  stops: { title: string; time?: string }[];
  destination: string;
  returnTo: string;
}) {
  const middle = stops
    .filter((s) => !/toplanış|dönüş/i.test(s.title))
    .slice(0, 3);
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
        <Route size={12} aria-hidden /> İstiqamət və marşrut xətti
      </p>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-[11px] font-semibold">
        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-green-800">
          <MapPin size={11} aria-hidden /> {start}
        </span>
        <ArrowRight size={12} className="text-slate-300" aria-hidden />
        {middle.map((s, i) => (
          <span key={`${s.title}-${i}`} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-slate-500">
            {s.title}
            <ArrowRight size={11} className="text-slate-300" aria-hidden />
          </span>
        ))}
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-1 text-orange-700">
          <Flag size={11} aria-hidden /> {destination}
        </span>
        <ArrowRight size={12} className="text-slate-300" aria-hidden />
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-slate-500">
          <Undo2 size={11} aria-hidden /> {returnTo}
        </span>
      </div>
    </div>
  );
}

export function ToursClient() {
  const [tours, setTours] = useState<TourRow[]>([]);
  const [layouts, setLayouts] = useState<BusLayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [openTourId, setOpenTourId] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [timeline, setTimeline] = useState<{ title: string; time: string }[]>([{ title: "Toplanış", time: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/partner/tours", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    setTours(d.tours ?? []);
    setLayouts(d.busLayouts ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function setF(field: string, v: string | boolean) { setForm((f) => ({ ...f, [field]: v })); }

  async function createTour() {
    setError("");
    if (form.title.trim().length < 3) { setError("Turun adını yazın."); return; }
    if (!form.category) { setError("Kateqoriya seçin."); return; }
    if (!form.city) { setError("Şəhər seçin."); return; }
    if (!form.priceAzn || parseFloat(form.priceAzn) <= 0) { setError("Adam başı qiyməti yazın."); return; }
    if (!form.startDate || !form.startTime || !form.endDate || !form.endTime) { setError("Başlama və bitmə tarixi/saatını seçin."); return; }
    if (form.startAddress.trim().length < 3) { setError("Toplanış nöqtəsi ünvanını yazın."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/partner/tours", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          category: form.category,
          city: form.city,
          description: form.description.trim() || undefined,
          priceAzn: parseFloat(form.priceAzn),
          startDatetime: new Date(`${form.startDate}T${form.startTime}`).toISOString(),
          endDatetime: new Date(`${form.endDate}T${form.endTime}`).toISOString(),
          startAddress: form.startAddress.trim(),
          destination: form.destination.trim() || undefined,
          timeline: timeline.filter((t) => t.title.trim()).map((t) => ({ title: t.title.trim(), time: t.time || undefined })),
          busLayoutId: form.busLayoutId || undefined,
          included: form.included.trim() || undefined,
          excluded: form.excluded.trim() || undefined,
          publish: form.publish,
        }),
      });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Tur yaradıla bilmədi."); return; }
      setModal(false);
      setForm(emptyForm);
      setTimeline([{ title: "Toplanış", time: "" }]);
      load();
      if (d.tourId) { setOpenTourId(d.tourId); }
    } finally {
      setBusy(false);
    }
  }

  async function patchTour(id: string, action: "publish" | "unpublish" | "cancel") {
    const res = await fetch(`/api/partner/tours/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) load();
  }

  const activeBuses = tours.filter((t) => t.totalSeats > 0 && t.status !== "CANCELLED");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Tur & Avtobus idarəetməsi</h1>
          <p className="mt-1 text-sm text-slate-500">Turlarını yaradın, marşrut xəttini və boş yerləri idarə edin — hamısı tətbiqlə sinxron.</p>
        </div>
        <Button onClick={() => setModal(true)} size="lg">+ Yeni tur yarat</Button>
      </div>

      {/* Tur rezervasiyası üçün depozit tələbi — Ayarlar'dan buraya köçürülüb */}
      <DepositSettingsCard partnerType="TOUR" />

      {/* Bütün aktiv avtobuslar — vahid siyahı */}
      {activeBuses.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <BusFront size={18} className="text-green-700" aria-hidden /> Aktiv avtobuslar və istiqamətlər
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Hər avtobusun marşrutu, boş/dolu yer xülasəsi və statusu bir yerdə.
              </p>
            </div>
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
              {activeBuses.length} aktiv nəqliyyat
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeBuses.map((t) => {
              const pct = t.totalSeats > 0 ? Math.round((t.bookedSeats / t.totalSeats) * 100) : 0;
              return (
                <div key={`bus-${t.id}`} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{t.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{t.busName ?? "Avtobus"} • {fmtDateTime(t.startDatetime)}</p>
                    </div>
                    <StatusBadge status={t.status} label={STATUS_LABELS[t.status] ?? t.status} />
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <MapPin size={11} className="text-green-700" aria-hidden />
                    <span className="truncate">{t.startAddress ?? "Toplanış nöqtəsi"}</span>
                    <ArrowRight size={10} className="shrink-0 text-slate-300" aria-hidden />
                    <Flag size={11} className="shrink-0 text-orange-500" aria-hidden />
                    <span className="truncate text-orange-700">{t.destination ?? t.title.split("—")[0].trim()}</span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span className="inline-flex items-center gap-1"><Users size={10} aria-hidden /> {t.totalSeats} yer</span>
                      <span>{t.bookedSeats} dolu / {t.availableSeats} boş{t.blockedSeats > 0 ? ` / ${t.blockedSeats} bağlı` : ""}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-gradient-to-r from-green-600 to-orange-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenTourId(openTourId === t.id ? null : t.id)}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-green-700 hover:text-green-800"
                  >
                    Oturacaq xəritəsi <ArrowRight size={11} aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}


      {/* Tur siyahısı */}
      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
      ) : tours.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-lg font-bold text-slate-700">Hələ heç bir tur yoxdur</p>
          <p className="mt-2 text-sm text-slate-500">İlk turunuzu yaradın — nəqliyyat növünü seçdikdə oturacaq sxemi avtomatik yaranır.</p>
          <div className="mt-5"><Button onClick={() => setModal(true)}>+ Yeni tur yarat</Button></div>
        </div>
      ) : (
        <div className="space-y-3">
          {tours.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
                    <StatusBadge status={t.status} label={STATUS_LABELS[t.status] ?? t.status} />
                    <Badge tone="slate">{t.category}</Badge>
                    <Badge tone="blue">{t.city}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {fmtDateTime(t.startDatetime)} → {fmtDateTime(t.endDatetime)} • {fmtAzn(t.priceAzn)} / nəfər
                    {t.busName && ` • ${t.busName}`}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                    <span className="rounded-full bg-green-100 px-2.5 py-1 text-green-800">{t.availableSeats} boş</span>
                    <span className="rounded-full bg-orange-100 px-2.5 py-1 text-orange-700">{t.bookedSeats} rezerv</span>
                    {t.totalSeats > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-500">{t.totalSeats} yer ümumi</span>}
                  </div>
                  {t.totalSeats > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <BusFront size={13} className="text-green-700" aria-hidden />
                      {t.busName ?? `${t.totalSeats} yerlik avtobus`} — {t.bookedSeats} dolu, {t.availableSeats} boş{t.blockedSeats > 0 ? `, ${t.blockedSeats} bağlı` : ""}
                    </p>
                  )}
                  <div className="mt-3">
                    <RouteLine
                      start={t.startAddress ?? "Toplanış nöqtəsi"}
                      stops={t.timeline}
                      destination={t.destination ?? t.title.split("—")[0].trim()}
                      returnTo={t.startAddress ?? "Toplanış nöqtəsi"}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {t.totalSeats > 0 && (
                    <Button variant="secondary" size="sm" onClick={() => { setOpenTourId(openTourId === t.id ? null : t.id); }}>
                      {openTourId === t.id ? "Xəritəni bağla" : "Oturacaq xəritəsi"}
                    </Button>
                  )}
                  {t.status === "DRAFT" && <Button variant="primary" size="sm" onClick={() => patchTour(t.id, "publish")}>Dərc et</Button>}
                  {t.status === "PUBLISHED" && <Button variant="outline" size="sm" onClick={() => patchTour(t.id, "unpublish")}>Qaralamaya al</Button>}
                  {t.status !== "CANCELLED" && <Button variant="danger" size="sm" onClick={() => { if (confirm(`"${t.title}" turu ləğv edilsin? İstifadəçilərə xəbər verilir.`)) patchTour(t.id, "cancel"); }}>Ləğv et</Button>}
                </div>
              </div>

              {openTourId === t.id && (
                <div className="border-t border-slate-100 p-5">
                  <SeatMap tourId={t.id} busName={t.busName} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tur yaratma modalı — məcburi sahələr (Bölmə 7.2) */}
      <Modal open={modal} onClose={() => setModal(false)} title="Yeni tur yarat" wide>
        {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Turun adı *</span>
            <input className={inputCls} placeholder="məs. Qəbələ — Şahdağ günü turu" value={form.title} onChange={(e) => setF("title", e.target.value)} />
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Kateqoriya *</span>
            <select className={inputCls} value={form.category} onChange={(e) => setF("category", e.target.value)}>
              <option value="">Seç</option>
              {Object.keys(TOUR_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Şəhər *</span>
            <select className={inputCls} value={form.city} onChange={(e) => setF("city", e.target.value)}>
              <option value="">Seç</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Adam başı qiymət (AZN) *</span>
            <input type="number" min={1} step="0.01" className={inputCls} placeholder="45" value={form.priceAzn} onChange={(e) => setF("priceAzn", e.target.value)} />
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Nəqliyyat növü</span>
            <select className={inputCls} value={form.busLayoutId} onChange={(e) => setF("busLayoutId", e.target.value)}>
              <option value="">Nəqliyyatsız (qeydiyyat forması üçün)</option>
              {layouts.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <span className="mt-1 block text-xs text-slate-400">Seçildikdə oturacaq sxemi avtomatik yaranır.</span>
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Təsvir</span>
            <textarea rows={3} className={inputCls} placeholder="Tur barədə qısa təsvir..." value={form.description} onChange={(e) => setF("description", e.target.value)} />
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Başlama tarixi/saatı *</span>
            <div className="flex gap-2">
              <input type="date" className={inputCls} value={form.startDate} onChange={(e) => setF("startDate", e.target.value)} />
              <input type="time" className={inputCls} value={form.startTime} onChange={(e) => setF("startTime", e.target.value)} />
            </div>
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Bitmə tarixi/saatı *</span>
            <div className="flex gap-2">
              <input type="date" className={inputCls} value={form.endDate} onChange={(e) => setF("endDate", e.target.value)} />
              <input type="time" className={inputCls} value={form.endTime} onChange={(e) => setF("endTime", e.target.value)} />
            </div>
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Toplanış nöqtəsi (ünvan) *</span>
            <input className={inputCls} placeholder="məs. Bakı, Gənclik Mall qarşısı" value={form.startAddress} onChange={(e) => setF("startAddress", e.target.value)} />
            <span className="mt-1 block text-xs text-slate-400">Tətbiqdə xəritə pini kimi görünür.</span>
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Təyinat yeri</span>
            <input className={inputCls} placeholder="məs. Qəbələ" value={form.destination} onChange={(e) => setF("destination", e.target.value)} />
            <span className="mt-1 block text-xs text-slate-400">Marşrut xəttində «təyinat» kimi görünür.</span>
          </label>

          {/* Marşrut mərhələləri */}
          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Marşrut mərhələləri (timeline)</span>
            <div className="space-y-2">
              {timeline.map((t, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputCls} placeholder="məs. Toplanış / Fasilə / Düşərgə / Aktivlik / Dönüş" value={t.title} onChange={(e) => setTimeline((arr) => arr.map((x, xi) => xi === i ? { ...x, title: e.target.value } : x))} />
                  <input type="time" className={`${inputCls} max-w-[130px]`} value={t.time} onChange={(e) => setTimeline((arr) => arr.map((x, xi) => xi === i ? { ...x, time: e.target.value } : x))} />
                  <button type="button" onClick={() => setTimeline((arr) => arr.filter((_, xi) => xi !== i))} className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" aria-label="Mərhələni sil"><X size={14} aria-hidden /></button>
                </div>
              ))}
              <button type="button" onClick={() => setTimeline((arr) => [...arr, { title: "", time: "" }])} className="text-sm font-semibold text-green-700 hover:text-green-800">+ Mərhələ əlavə et</button>
            </div>
          </div>

          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Daxil olan xidmətlər</span>
            <input className={inputCls} placeholder="Nəqliyyat, bələdçi, nahar" value={form.included} onChange={(e) => setF("included", e.target.value)} />
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Daxil olmayan xidmətlər</span>
            <input className={inputCls} placeholder="Şəxsi xərclər, sığorta" value={form.excluded} onChange={(e) => setF("excluded", e.target.value)} />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-2">
            <input type="checkbox" checked={form.publish} onChange={(e) => setF("publish", e.target.checked)} className="h-4 w-4 accent-green-700" />
            <span className="text-sm font-semibold text-slate-700">Dərc et — PUBLISHED (mobil tətbiqin event lentinə dərhal düşsün)</span>
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setModal(false)}>Ləğv et</Button>
          <Button loading={busy} onClick={createTour}>Turu yarat</Button>
        </div>
      </Modal>
    </div>
  );
}
