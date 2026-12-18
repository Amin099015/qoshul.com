"use client";

// Abunəlik və Ödənişlər — /panel/abunelik (Bölmə 7.5)
// Cari paket kartı, bitmə tarixi, limit istifadəsi, ödəniş tarixçəsi (qəbz), paketi yüksəltmə.
import { useCallback, useEffect, useState } from "react";
import { Check, CheckCheck, TriangleAlert } from "lucide-react";
import { Button, Alert, Badge, Modal, inputCls } from "@/components/ui/kit";
import { fmtAzn, fmtDate } from "@/lib/utils";

interface PlanRow { code: string; name: string; monthlyPrice: number; yearlyPrice: number; popular: boolean; features: string[] }
interface PayRow { id: string; amountAzn: number; method: string; receiptNo: string; paidAt: string }
interface SubData {
  partner: { name: string; type: string; status: string };
  subscription: { planName: string; planCode: string; status: string; startAt: string; endAt: string; amountAzn: number; daysLeft?: number } | null;
  limits: { maxActiveListings: number | null; maxStaff: number | null; usedActiveListings: number; usedStaff: number };
  plans: PlanRow[];
  payments: PayRow[];
}

export function SubscriptionClient() {
  const [data, setData] = useState<SubData | null>(null);
  const [upgrading, setUpgrading] = useState<PlanRow | null>(null);
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [method, setMethod] = useState<"CARD" | "TRANSFER">("CARD");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ receiptNo: string; amountAzn: number; method: string } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/partner/subscription", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    // Təmizlik qaydası: render-də impure çağırış yoxdur — daysLeft yükləmə vaxtında hesablanır
    if (d?.subscription) {
      d.subscription.daysLeft = Math.ceil((new Date(d.subscription.endAt).getTime() - Date.now()) / 86400000);
    }
    setData(d);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function upgrade() {
    if (!upgrading) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/partner/subscription/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode: upgrading.code, period, method }),
      });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Ödəniş alınmadı."); return; }
      setReceipt(d.receipt);
      setUpgrading(null);
      load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) return <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />;

  const sub = data.subscription;
  const daysLeft: number | null = sub?.daysLeft ?? null;
  const listingPct = data.limits.maxActiveListings ? Math.min(100, Math.round((data.limits.usedActiveListings / data.limits.maxActiveListings) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Abunəlik və Ödənişlər</h1>
        <p className="mt-1 text-sm text-slate-500">Aktiv paket, bitmə tarixi, ödəniş tarixçəsi və paketi yüksəltmə — komissiyasız birbaşa veb ödəniş.</p>
      </div>

      {/* Cari paket kartı */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`rounded-2xl border p-6 shadow-sm ${daysLeft !== null && daysLeft <= 7 ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-white"}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Cari paket</h2>
            {sub ? <Badge tone={daysLeft !== null && daysLeft <= 7 ? "orange" : "green"}>{daysLeft !== null && daysLeft <= 7 ? `${daysLeft} gün qalıb` : "Aktiv"}</Badge> : <Badge tone="red">Aktiv paket yoxdur</Badge>}
          </div>
          {sub ? (
            <>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">{sub.planName}</p>
              <p className="mt-1 text-sm text-slate-500">Başlama: {fmtDate(sub.startAt)} • Bitmə: <strong className="text-slate-700">{fmtDate(sub.endAt)}</strong></p>
              <p className="mt-1 text-xs text-slate-400">Ödənilən məbləğ: {fmtAzn(sub.amountAzn)}</p>
              {daysLeft !== null && daysLeft <= 7 && (
                <p className="flex items-center gap-2 rounded-xl bg-orange-100 px-3 py-2 text-sm font-semibold text-orange-700">
                  <TriangleAlert size={16} aria-hidden />
                  Paketinizin bitməsinə {daysLeft} gün qaldı — kəsintisiz yayım üçün yeniləyin.
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Aşağıdan paket seçərək abunəliyi başladın.</p>
          )}
        </div>

        {/* Limit istifadəsi */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Limit istifadəsi</h2>
          <div className="mt-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>Aktiv elan/tur</span>
                <span className={listingPct >= 80 ? "text-orange-600" : "text-slate-700"}>{data.limits.usedActiveListings} / {data.limits.maxActiveListings ?? "∞"}</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${listingPct >= 80 ? "bg-orange-500" : "bg-green-700"}`} style={{ width: `${data.limits.maxActiveListings ? listingPct : 8}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">məs. 3/5 aktiv elan</p>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>İşçi (staff) hesabı</span>
                <span className="text-slate-700">{data.limits.usedStaff} / {data.limits.maxStaff ?? "∞"}</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-[10%] rounded-full bg-blue-600" style={{ width: `${data.limits.maxStaff ? Math.min(100, (data.limits.usedStaff / data.limits.maxStaff) * 100) : 10}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Paketlər — yüksəltmə */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">Paketi yüksəlt</h2>
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          {data.plans.map((p) => {
            const current = sub?.planCode === p.code;
            const price = period === "yearly" ? p.yearlyPrice : p.monthlyPrice;
            return (
              <div key={p.code} className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${p.popular ? "border-orange-500 ring-2 ring-orange-500/30" : "border-slate-200"}`}>
                {p.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 px-3 py-1 text-[10px] font-bold text-white">ƏN POPULYAR</span>}
                <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{p.features[0] ?? ""}</p>
                <p className="mt-4 text-3xl font-extrabold text-slate-900">{fmtAzn(price)}<span className="text-sm font-medium text-slate-400">/{period === "yearly" ? "il" : "ay"}</span></p>
                <ul className="mt-4 space-y-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                      <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0 text-green-700" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button className="mt-5" full variant={p.popular ? "orange" : current ? "secondary" : "primary"} disabled={current} onClick={() => { setUpgrading(p); setReceipt(null); }}>
                  {current ? "Cari paketinizdir" : "Bu paketə keç"}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ödəniş tarixçəsi */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Ödəniş tarixçəsi (qəbzlər)</h2>
        </div>
        {data.payments.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Hələ ödəniş qeydi yoxdur.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-bold text-slate-500">
                <th className="px-5 py-3">Qəbz nömrəsi</th>
                <th className="px-5 py-3">Məbləğ</th>
                <th className="px-5 py-3">Üsul</th>
                <th className="px-5 py-3">Tarix</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{p.receiptNo}</td>
                  <td className="px-5 py-3 font-bold text-slate-800">{fmtAzn(p.amountAzn)}</td>
                  <td className="px-5 py-3 text-slate-600">{p.method === "CARD" ? "Bank kartı" : "Köçürmə"}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{new Date(p.paidAt).toLocaleString("az")}</td>
                  <td className="px-5 py-3 text-right"><a href="#" onClick={(e) => e.preventDefault()} className="text-xs font-semibold text-blue-600 underline underline-offset-2" title="PDF qəbz sandboxda simulyasiya olunur">Qəbz (PDF)</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Yüksəltmə modalı — ödəniş */}
      <Modal open={!!upgrading} onClose={() => setUpgrading(null)} title={`Paketə keçid: ${upgrading?.name}`}>
        {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {(["monthly", "yearly"] as const).map((per) => (
              <button key={per} onClick={() => setPeriod(per)} className={`rounded-xl border-2 px-4 py-3 text-center transition ${period === per ? "border-green-700 bg-green-50" : "border-slate-200 hover:border-slate-300"}`}>
                <span className="block text-sm font-bold text-slate-900">{per === "monthly" ? "Aylıq" : "İllik"}</span>
                <span className="block text-xs text-slate-500">{fmtAzn(per === "monthly" ? upgrading?.monthlyPrice ?? 0 : upgrading?.yearlyPrice ?? 0)}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(["CARD", "TRANSFER"] as const).map((m) => (
              <button key={m} onClick={() => setMethod(m)} className={`rounded-xl border-2 px-4 py-3 text-center transition ${method === m ? "border-orange-500 bg-orange-50" : "border-slate-200 hover:border-slate-300"}`}>
                <span className="block text-sm font-bold text-slate-900">{m === "CARD" ? "Bank kartı" : "Bank köçürməsi"}</span>
                <span className="block text-xs text-slate-500">{m === "CARD" ? "Visa / Mastercard" : "Hesabra köçürmə"}</span>
              </button>
            ))}
          </div>
          <p className="rounded-xl bg-blue-50 px-3 py-2.5 text-xs leading-relaxed text-blue-700">
            Yerli bank kartı və ya köçürmə ilə birbaşa veb ödəniş — App Store / Google Play komissiyası tətbiq olunmur.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setUpgrading(null)}>Ləğv et</Button>
            <Button variant="orange" loading={busy} onClick={upgrade}>Ödə və aktivləşdir</Button>
          </div>
        </div>
      </Modal>

      {/* Ödəniş qəbzi */}
      <Modal open={!!receipt} onClose={() => setReceipt(null)} title="Ödəniş qəbul edildi">
        {receipt && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
                <CheckCheck size={26} aria-hidden />
              </div>
            </div>
            <Info label="Qəbz nömrəsi" value={receipt.receiptNo} />
            <Info label="Məbləğ" value={fmtAzn(receipt.amountAzn)} />
            <Info label="Üsul" value={receipt.method === "CARD" ? "Bank kartı" : "Köçürmə"} />
            <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-700">Təsdiq e-poçtu göndərildi (Outbox-da görünür).</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
      <span className="text-slate-400">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  );
}
void inputCls;
