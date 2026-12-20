"use client";

// Ayarlar — /panel/ayarlar
// Şirkət/məkan məlumatlarının redaktəsi (masa sayı, tutum, sahə, xüsusiyyətlər, iş saatları),
// depozit standartları, bildirişlər və şifrə/təhlükəsizlik.
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Save, Settings, ShieldCheck } from "lucide-react";
import { Button, Alert, inputCls, Badge } from "@/components/ui/kit";
import { DepositSettingsCard } from "@/components/panel/DepositSettingsCard";
import { AMENITIES, VENUE_LOCATION_TYPES } from "@/lib/constants";

interface VenueSettings {
  capacity: number;
  areaSqm: number;
  tableCount: number;
  locationType: string;
  openTime: string;
  closeTime: string;
  amenities: string[];
  address: string;
}

const LOCATION_LABELS: Record<string, string> = {
  INDOOR: "Qapalı məkan",
  OUTDOOR: "Açıq hava",
  BOTH: "Hər ikisi",
  SEASONAL: "Mövsümi",
};

export function SettingsPageClient({ partnerName, partnerType }: { partnerName: string; partnerType: string }) {
  const [form, setForm] = useState<VenueSettings | null>(null);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pwdMsg, setPwdMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const isVenue = partnerType === "VENUE";

  const load = useCallback(async () => {
    if (!isVenue) { setForm(null); return; }
    const res = await fetch("/api/partner/venue", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const venues = await res.json();
    const v = Array.isArray(venues) ? venues[0] : null;
    if (v) {
      setForm({
        capacity: v.capacity ?? 0,
        areaSqm: v.areaSqm ?? 0,
        tableCount: v.tables ?? v.tableCount ?? 0,
        locationType: v.locationType ?? "",
        openTime: v.openTime ?? "",
        closeTime: v.closeTime ?? "",
        amenities: v.amenities ?? [],
        address: v.address ?? "",
      });
    } else {
      setForm({ capacity: 0, areaSqm: 0, tableCount: 0, locationType: "", openTime: "", closeTime: "", amenities: [], address: "" });
    }
  }, [isVenue]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    if (!pwdMsg) return;
    const t = setTimeout(() => setPwdMsg(null), 4000);
    return () => clearTimeout(t);
  }, [pwdMsg]);

  function toggleAmenity(a: string) {
    setForm((f) => f && { ...f, amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] });
  }

  async function saveVenue() {
    if (!form) return;
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/partner/venue/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          capacity: Number(form.capacity) || 0,
          areaSqm: Number(form.areaSqm) || 0,
          tableCount: Number(form.tableCount) || 0,
          locationType: form.locationType || null,
          openTime: form.openTime,
          closeTime: form.closeTime,
          amenitiesJson: JSON.stringify(form.amenities),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ tone: "error", text: d.error ?? "Saxlanılmadı." }); return; }
      setMsg({ tone: "success", text: "Məkan məlumatları yeniləndi — tətbiqdə dərhal görünür." });
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    setPwdMsg(null);
    if (pwd.next.length < 8) { setPwdMsg({ tone: "error", text: "Yeni şifrə ən azı 8 simvol olmalıdır." }); return; }
    if (pwd.next !== pwd.confirm) { setPwdMsg({ tone: "error", text: "Yeni şifrələr üst-üstə düşmür." }); return; }
    setBusy(true);
    const res = await fetch("/api/partner/settings/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwd.current, newPassword: pwd.next }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setPwdMsg({ tone: "error", text: d.error ?? "Şifrə dəyişdirilə bilmədi." }); return; }
    setPwdMsg({ tone: "success", text: d.message ?? "Şifrəniz yeniləndi." });
    setPwd({ current: "", next: "", confirm: "" });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <Settings size={24} className="text-green-700" aria-hidden /> Ayarlar
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Şirkət/məkan məlumatları, depozit standartları, bildirişlər və şifrə/təhlükəsizlik.
        </p>
      </div>

      {/* Şirkət məlumatları */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Şirkət məlumatları</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Info label="Biznes adı" value={partnerName} />
          <Info label="Növ" value={isVenue ? "Məkan" : "Tur şirkəti"} />
          <Info label="Təsdiq nişanı" value={<span className="inline-flex items-center gap-1"><BadgeCheck size={14} className="text-green-700" aria-hidden />Qoshul tərəfindən təsdiqlənib</span>} />
        </div>
      </div>

      {/* Məkan parametrlərinin redaktəsi (yalnız məkanlar) */}
      {isVenue && form && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Məkan parametrləri</h2>
          <p className="mt-1 text-xs text-slate-500">Qeydiyyatda yığılan bütün məlumatlar burada redaktə olunur — tətbiqdə dərhal görünür.</p>
          {msg && <div className="mt-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Ümumi tutum (nəfər)</span>
              <input type="number" min={1} className={inputCls} value={form.capacity} onChange={(e) => setForm((f) => f && { ...f, capacity: +e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Masa sayı</span>
              <input type="number" min={0} className={inputCls} value={form.tableCount} onChange={(e) => setForm((f) => f && { ...f, tableCount: +e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Sahəsi (m²)</span>
              <input type="number" min={0} step="any" className={inputCls} value={form.areaSqm} onChange={(e) => setForm((f) => f && { ...f, areaSqm: +e.target.value })} />
            </label>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Yerləşmə növü</span>
              <select className={inputCls} value={form.locationType} onChange={(e) => setForm((f) => f && { ...f, locationType: e.target.value })}>
                <option value="">Seçilməyib</option>
                {Object.entries(LOCATION_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Açılış saatı</span>
              <input type="time" className={inputCls} value={form.openTime} onChange={(e) => setForm((f) => f && { ...f, openTime: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Bağlanma saatı</span>
              <input type="time" className={inputCls} value={form.closeTime} onChange={(e) => setForm((f) => f && { ...f, closeTime: e.target.value })} />
            </label>
          </div>

          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-700">Xüsusiyyətlər</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const on = form.amenities.includes(a);
                return (
                  <button
                    type="button"
                    key={a}
                    onClick={() => toggleAmenity(a)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      on ? "border-green-700 bg-green-100 text-green-800 shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <Button loading={busy} onClick={saveVenue}>
              <Save size={15} aria-hidden /> Dəyişiklikləri saxla
            </Button>
          </div>
        </div>
      )}

      {/* Depozit standartları */}
      <DepositSettingsCard partnerType={partnerType} />

      {/* Şifrə / təhlükəsizlik */}
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShieldCheck size={18} className="text-green-700" aria-hidden /> Şifrə və təhlükəsizlik
        </h2>
        {pwdMsg && <div className="mt-3"><Alert tone={pwdMsg.tone}>{pwdMsg.text}</Alert></div>}
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Hazırkı şifrə</span>
            <input type="password" className={inputCls} value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Yeni şifrə</span>
            <input type="password" className={inputCls} placeholder="ən azı 8 simvol" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Yeni şifrə (təkrar)</span>
            <input type="password" className={inputCls} value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
          </label>
          <Button loading={busy} onClick={changePassword}>Şifrəni yenilə</Button>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}

void Badge;
