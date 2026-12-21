"use client";

// Məkan & Masa İdarəetməsi — /panel/mekan (Bölmə 7.3)
// Canlı doluluq sliderı (+/- düymələri), zonalar, kampaniya elanları və
// KABİNETLƏR VƏ MASALAR üzrə fərdi idarəetmə (status + fərdi depozit + plan görünüşü).
import { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Button, Alert, inputCls, Badge, Modal } from "@/components/ui/kit";
import { AMENITIES } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";
import { SpacesManager } from "./SpacesManager";

interface Zone { id: string; name: string; totalTables: number; availableTables: number }
interface Campaign { id: string; title: string; description?: string | null; kind: string; startAt: string | null; status: string; createdAt: string }
interface VenueData {
  id: string; name: string; city: string; category: string; openTime: string; closeTime: string;
  capacity: number; currentAvailableSeats: number; amenities: string[]; zones: Zone[]; events: Campaign[];
}

export function VenueClient() {
  const [venues, setVenues] = useState<VenueData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [campaignModal, setCampaignModal] = useState<VenueData | null>(null);
  const [campaign, setCampaign] = useState({ title: "", description: "", kind: "CAMPAIGN", startAt: "" });
  const [campaignError, setCampaignError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/partner/venue", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    setVenues(Array.isArray(d) ? d : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  async function saveAvailability(v: VenueData, value: number, zoneEdits?: { id: string; availableTables: number }[]) {
    setSaving(true);
    try {
      const res = await fetch("/api/partner/venue", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: v.id,
          currentAvailableSeats: Math.max(0, Math.min(value, v.capacity)),
          ...(zoneEdits ? { zoneUpdates: zoneEdits } : {}),
        }),
      });
      const d = await res.json();
      if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Yadda saxlanılmadı." }); return; }
      setVenues((vs) => vs.map((x) => (x.id === v.id ? { ...x, currentAvailableSeats: Math.max(0, Math.min(value, v.capacity)) } : x)));
      setMsg({ ok: true, text: "Dərhal mobil tətbiqə yansıdıldı." });
      if (zoneEdits) load();
    } finally {
      setSaving(false);
    }
  }

  async function createCampaign() {
    if (!campaignModal) return;
    setCampaignError("");
    if (campaign.title.trim().length < 3) { setCampaignError("Kampaniya başlığını yazın."); return; }
    const res = await fetch("/api/partner/venue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        venueId: campaignModal.id,
        title: campaign.title.trim(),
        description: campaign.description.trim() || undefined,
        kind: campaign.kind,
        startAt: campaign.startAt ? new Date(campaign.startAt).toISOString() : undefined,
      }),
    });
    const d = await res.json();
    if (!res.ok) { setCampaignError(d.error ?? "Kampaniya yaradıla bilmədi."); return; }
    setCampaignModal(null);
    setCampaign({ title: "", description: "", kind: "CAMPAIGN", startAt: "" });
    setMsg({ ok: true, text: d.message ?? "Kampaniya dərc edildi." });
    load();
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />;

  if (venues.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-lg font-bold text-slate-700">Məkan məlumatı tapılmadı</p>
        <p className="mt-2 text-sm text-slate-500">Qeydiyyat müraciətiniz təsdiqlənib, amma məkan qeydi yaradılmayıbsa Qoshul komandası ilə əlaqə saxlayın.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Məkan & Masa idarəetməsi</h1>
        <p className="mt-1 text-sm text-slate-500">
          Boş yer sayı, zonalar, masaların və kabinetlərin fərdi idarəetməsi (status + depozit) — hamısı burada.
        </p>
      </div>

      {msg && <Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert>}

      {venues.map((v) => {
        const pct = Math.round((v.currentAvailableSeats / Math.max(1, v.capacity)) * 100);
        return (
          <div key={v.id} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{v.name}</h2>
                  <Badge tone="blue">{v.category}</Badge>
                  <Badge tone="slate">{v.city}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">İş saatları: {v.openTime} – {v.closeTime} • Ümumi tutum: {v.capacity} nəfər</p>
              </div>
              <Button variant="orange" size="sm" onClick={() => setCampaignModal(v)}>+ Kampaniya elan et</Button>
            </div>

            {/* Canlı doluluq — slider + +/- */}
            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-slate-900">Hazırda neçə boş masa / nəfərlik yer var?</p>
                <div className="flex items-center gap-2">
                  <button onClick={() => saveAvailability(v, v.currentAvailableSeats - 1)} disabled={saving || v.currentAvailableSeats <= 0} className="h-10 w-10 rounded-xl border border-slate-300 bg-white text-lg font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40" aria-label="Azalt">−</button>
                  <span className="w-24 text-center text-2xl font-extrabold text-green-700">{v.currentAvailableSeats}</span>
                  <button onClick={() => saveAvailability(v, v.currentAvailableSeats + 1)} disabled={saving || v.currentAvailableSeats >= v.capacity} className="h-10 w-10 rounded-xl border border-slate-300 bg-white text-lg font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40" aria-label="Artır">+</button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={v.capacity}
                value={v.currentAvailableSeats}
                onChange={(e) => setVenues((vs) => vs.map((x) => (x.id === v.id ? { ...x, currentAvailableSeats: +e.target.value } : x)))}
                onMouseUp={(e) => saveAvailability(v, +(e.target as HTMLInputElement).value)}
                onTouchEnd={(e) => saveAvailability(v, +(e.target as HTMLInputElement).value)}
                onKeyUp={() => {}}
                className="mt-4 w-full accent-green-700"
                aria-label="Boş yer sayı sürüşdürücüsü"
              />
              <div className="mt-1 flex justify-between text-xs text-slate-400">
                <span>0 (dolu)</span>
                <span className={pct < 20 ? "font-bold text-orange-600" : ""}>{pct}% boş</span>
                <span>{v.capacity} (tam tutum)</span>
              </div>
            </div>

            {/* Zonalar */}
            {v.zones.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900">Zonalar</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {v.zones.map((z) => (
                    <div key={z.id} className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-sm font-bold text-slate-800">{z.name}</p>
                      <p className="mt-1 text-xs text-slate-400">{z.totalTables} masa ümumi</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-lg font-extrabold text-green-700">{z.availableTables}</span>
                        <div className="flex gap-1.5">
                          <button onClick={() => saveAvailability(v, v.currentAvailableSeats, v.zones.map((zz) => zz.id === z.id ? { id: zz.id, availableTables: Math.max(0, zz.availableTables - 1) } : { id: zz.id, availableTables: zz.availableTables }))} disabled={saving} className="h-8 w-8 rounded-lg border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40">−</button>
                          <button onClick={() => saveAvailability(v, v.currentAvailableSeats, v.zones.map((zz) => zz.id === z.id ? { id: zz.id, availableTables: Math.min(zz.totalTables, zz.availableTables + 1) } : { id: zz.id, availableTables: zz.availableTables }))} disabled={saving} className="h-8 w-8 rounded-lg border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40">+</button>
                        </div>
                      </div>
                      <p className="mt-1 text-[10px] font-semibold text-slate-400">boş masa</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Xüsusiyyətlər */}
            {v.amenities.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {v.amenities.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-800"><Check size={11} strokeWidth={3} aria-hidden /> {a}</span>
                ))}
              </div>
            )}

            {/* Kampaniyalar */}
            {v.events.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900">Kampaniya / tədbir elanları</h3>
                <ul className="mt-3 space-y-2">
                  {v.events.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <Badge tone={e.kind === "EVENT" ? "blue" : "orange"}>{e.kind === "EVENT" ? "Tədbir" : "Kampaniya"}</Badge>
                      <span className="text-sm font-semibold text-slate-800">{e.title}</span>
                      {e.startAt && <span className="text-xs text-slate-500">{fmtDateTime(e.startAt)}</span>}
                      <span className="ml-auto rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">Tətbiqdə yayımlandı</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}

      {/* Kabinetlər və Masalar — fərdi idarəetmə (status + fərdi depozit + plan görünüşü) */}
      <SpacesManager />

      {/* Kampaniya modalı */}
      <Modal open={!!campaignModal} onClose={() => setCampaignModal(null)} title={`Kampaniya elan et — ${campaignModal?.name}`}>
        {campaignError && <div className="mb-4"><Alert tone="error">{campaignError}</Alert></div>}
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Başlıq *</span>
            <input className={inputCls} placeholder="məs. Cümə axşamı — 2 al 1 ödə" value={campaign.title} onChange={(e) => setCampaign((c) => ({ ...c, title: e.target.value }))} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Açıqlama</span>
            <textarea rows={2} className={inputCls} placeholder="Canlı musiqi gecəsi, endirim şərtləri..." value={campaign.description} onChange={(e) => setCampaign((c) => ({ ...c, description: e.target.value }))} />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Növ</span>
              <select className={inputCls} value={campaign.kind} onChange={(e) => setCampaign((c) => ({ ...c, kind: e.target.value }))}>
                <option value="CAMPAIGN">Kampaniya (endirim/təklif)</option>
                <option value="EVENT">Tədbir (canlı proqram)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Başlama tarixi</span>
              <input type="datetime-local" className={inputCls} value={campaign.startAt} onChange={(e) => setCampaign((c) => ({ ...c, startAt: e.target.value }))} />
            </label>
          </div>
          <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-700">Yaradılan kimi tətbiqdəki vahid event lentinə düşür.</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCampaignModal(null)}>Ləğv et</Button>
            <Button variant="orange" onClick={createCampaign}>Dərc et</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
