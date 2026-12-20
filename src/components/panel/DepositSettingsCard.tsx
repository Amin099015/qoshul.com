"use client";

// Depozit tələbi — məkan və tur partnyorları üçün (Rust backend: /api/media/deposit/*)
// Demo rejimində tam işləyir: açar, məbləğ, birim və qayda qeydi.
import { useCallback, useEffect, useState } from "react";
import { Coins, Info, Loader2, ShieldCheck } from "lucide-react";
import { Alert, Button, inputCls } from "@/components/ui/kit";

interface Deposit {
  enabled: boolean;
  amount: number;
  per: string;
  note: string;
}

const PER_LABELS: Record<string, string> = {
  PERSON: "adam başı",
  TABLE: "masa başı",
  FIXED: "ümumi məbləğ",
};

export function DepositSettingsCard({ partnerType }: { partnerType: string }) {
  const [deposit, setDeposit] = useState<Deposit>({ enabled: false, amount: 0, per: "PERSON", note: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/media/deposit/settings", { cache: "no-store" });
    const d = await res.json().catch(() => null);
    if (res.ok && d?.deposit) setDeposit(d.deposit as Deposit);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/media/deposit/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: deposit.enabled, amount: Number(deposit.amount) || 0, per: deposit.per, note: deposit.note }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({ tone: "error", text: d.error ?? "Depozit parametrləri saxlanılmadı." });
        return;
      }
      setMsg({ tone: "success", text: "Depozit tələbi saxlanıldı — mobil tətbiqdə və vitrin kartında görünəcək." });
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-8">
        <Loader2 className="h-6 w-6 animate-spin text-green-700" aria-hidden />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
            <Coins size={20} aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Depozit tələbi</h2>
            <p className="text-xs text-slate-500">
              {partnerType === "TOUR" ? "Bu tur/rezervasiya üçün depozit tələb olunsun" : "Bu rezervasiya üçün depozit tələb olunsun"}
            </p>
          </div>
        </div>
        {/* Aktiv/deaktiv açarı */}
        <button
          type="button"
          role="switch"
          aria-checked={deposit.enabled}
          onClick={() => setDeposit((d) => ({ ...d, enabled: !d.enabled }))}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${deposit.enabled ? "bg-green-700" : "bg-slate-300"}`}
        >
          <span className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform ${deposit.enabled ? "translate-x-7" : "translate-x-1"}`} />
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Depozit məbləği (AZN)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            className={inputCls}
            placeholder="məs. 15"
            value={deposit.amount || ""}
            onChange={(e) => setDeposit((d) => ({ ...d, amount: parseFloat(e.target.value) || 0 }))}
            disabled={!deposit.enabled}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Birim</span>
          <select
            className={inputCls}
            value={deposit.per}
            onChange={(e) => setDeposit((d) => ({ ...d, per: e.target.value }))}
            disabled={!deposit.enabled}
          >
            {Object.entries(PER_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">Şərt / qayda qeydi</span>
        <textarea
          rows={2}
          maxLength={400}
          className={`${inputCls} resize-none`}
          placeholder="məs. Rezervasiya zamanı məbləğ hesaba daxildir, ləğv halında 24 saat öncə xəbərdarlıq edilməlidir"
          value={deposit.note}
          onChange={(e) => setDeposit((d) => ({ ...d, note: e.target.value }))}
          disabled={!deposit.enabled}
        />
      </label>

      {msg && <div className="mt-4"><Alert tone={msg.tone}>{msg.text}</Alert></div>}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
          <Info size={13} className="mt-0.5 shrink-0" aria-hidden />
          Müştəri Qoshul mobil tətbiqində rezervasiya edərkən və veb vitrin kartında/modalında bu depozit aydın görünür.
        </p>
        <Button variant="orange" loading={busy} onClick={save}>
          <ShieldCheck size={15} aria-hidden /> Saxla
        </Button>
      </div>
    </div>
  );
}
