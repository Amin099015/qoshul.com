"use client";

// Abunəlik və Ödənişlər — /panel/abunelik
// MANUAL ÖDƏNİŞ (Stripe/kart ödənişi YOXDUR):
// paket seç → "Ödəniş məlumatı al" → komanda kart məlumatını e-poçtla göndərir →
// partnyor köçürmə edib çeki göndərir → Super Admin təsdiqləyir → 30 gün ACTIVE.
// Qiymətlər Rust `pricing_plans`-dan gəlir (vahid mənbə).
import { useCallback, useEffect, useState } from "react";
import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Info,
  Loader2,
  MailCheck,
  ReceiptText,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { Alert, Badge, Button, Modal, inputCls } from "@/components/ui/kit";
import { fmtAzn, fmtDate } from "@/lib/utils";

interface PlanRow {
  code: string;
  name: string;
  monthlyPrice: number;
  perLeadQapik: number;
  popular: boolean;
  tag: string | null;
  features: string[];
}
interface PaymentRow {
  id: string;
  amountAzn: number;
  method: string;
  receiptNo: string;
  paidAt: string;
  confirmedAt: string | null;
  status: string;
  note: string | null;
  planName: string;
  planCode: string;
}
interface SubData {
  partner: { name: string; type: string; status: string };
  subscription: {
    planName: string; planCode: string; perLeadQapik: number; status: string;
    startAt: string; endAt: string; amountAzn: number; daysLeft: number;
  } | null;
  pending: {
    paymentId: string; planName: string; planCode: string; amountAzn: number;
    receiptNo: string; requestedAt: string; note: string | null;
  } | null;
  limits: { maxActiveListings: number | null; maxStaff: number | null; usedActiveListings: number; usedStaff: number };
  plans: PlanRow[];
  periodDays: number;
  payments: PaymentRow[];
  notice: string;
}

const PAYMENT_STATUS: Record<string, { label: string; tone: "green" | "orange" | "red" | "slate" }> = {
  CONFIRMED: { label: "Təsdiqləndi", tone: "green" },
  PENDING: { label: "Gözləyir", tone: "orange" },
  REJECTED: { label: "Rədd edildi", tone: "red" },
};

export function SubscriptionClient() {
  const [data, setData] = useState<SubData | null>(null);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [requestResult, setRequestResult] = useState<{ planName: string; amountAzn: number; receiptNo: string } | null>(null);
  const [receiptNote, setReceiptNote] = useState("Çek göndərildi");
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptDone, setReceiptDone] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/partner/subscription", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    setData(d);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  async function requestPayment(plan: PlanRow) {
    setBusyPlan(plan.code);
    setError("");
    try {
      const res = await fetch("/api/partner/subscription/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode: plan.code }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "Ödəniş sorğusu göndərilmədi.");
        return;
      }
      setRequestResult({ planName: d.request?.planName ?? plan.name, amountAzn: d.request?.amountAzn ?? plan.monthlyPrice, receiptNo: d.request?.receiptNo ?? "" });
      setToast({ tone: "success", text: d.message ?? "Ödəniş sorğusu göndərildi." });
      await load();
    } finally {
      setBusyPlan(null);
    }
  }

  async function submitReceipt() {
    if (!data?.pending) return;
    setReceiptBusy(true);
    setError("");
    try {
      const res = await fetch("/api/partner/subscription/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: data.pending.paymentId, note: receiptNote.trim() || "Çek göndərildi" }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "Çek qeydi göndərilmədi.");
        return;
      }
      setReceiptDone(true);
      setToast({ tone: "success", text: d.message ?? "Çek qeydi göndərildi." });
      await load();
    } finally {
      setReceiptBusy(false);
    }
  }

  if (!data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />;
  }

  const sub = data.subscription;
  const pending = data.pending;
  const listingPct = data.limits.maxActiveListings
    ? Math.min(100, Math.round((data.limits.usedActiveListings / data.limits.maxActiveListings) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed right-4 top-4 z-[60] max-w-sm">
          <Alert tone={toast.tone}>{toast.text}</Alert>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Abunəlik və Ödənişlər</h1>
        <p className="mt-1 text-sm text-slate-500">
          30 günlük abunə, ödəniş sorğusu, çek təsdiqi və tarixçə — hamısı bir paneldə.
        </p>
      </div>

      {/* Manual ödəniş izahı — dəqiq mətn */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-sm leading-relaxed text-blue-900">
        <Info size={18} className="mt-0.5 shrink-0 text-blue-600" aria-hidden />
        <p>{data.notice || "Qoshul-da ödənişlər rəsmi e-poçt üzərindən bank kartı köçürməsi və çek təsdiqi ilə həyata keçirilir. Təsdiqdən sonra admin paneliniz 30 gün ərzində tam aktiv olur."}</p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {/* Cari paket + pending */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className={`self-start rounded-2xl border p-6 shadow-sm ${sub && sub.daysLeft <= 5 ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-white"}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Cari paket</h2>
            {sub ? (
              <Badge tone={sub.daysLeft <= 5 ? "orange" : "green"}>
                {sub.daysLeft} gün qalıb
              </Badge>
            ) : (
              <Badge tone={pending ? "orange" : "red"}>{pending ? "Çek yoxlanılır" : "Aktiv paket yoxdur"}</Badge>
            )}
          </div>
          {sub ? (
            <>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">{sub.planName}</p>
              <p className="mt-1 text-sm text-slate-500">
                Başlama: {fmtDate(sub.startAt)} • Bitmə: <strong className="text-slate-700">{fmtDate(sub.endAt)}</strong>
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Ödənilən: {fmtAzn(sub.amountAzn)} • Komissiya: +{sub.perLeadQapik} qəpik / müştəri
              </p>
              {sub.daysLeft <= 5 && (
                <p className="mt-3 flex items-center gap-2 rounded-xl bg-orange-100 px-3 py-2 text-sm font-semibold text-orange-700">
                  <TriangleAlert size={16} aria-hidden />
                  Paketinizin bitməsinə {sub.daysLeft} gün qaldı — yeniləmə üçün yeni sorğu göndərin.
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Aşağıdan paket seçərək ödəniş sorğusu göndərin.</p>
          )}
        </div>

        {/* Gözləyən çek */}
        <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Clock3 size={18} className="text-orange-600" aria-hidden /> Çek yoxlanılır (Təsdiq gözləyir)
            </h2>
            {pending && <Badge tone="orange">PENDING</Badge>}
          </div>
          {pending ? (
            <>
              <p className="mt-3 text-xl font-extrabold text-slate-900">{pending.planName}</p>
              <p className="mt-1 text-xs text-slate-500">
                {fmtAzn(pending.amountAzn)} • Sorğu: {new Date(pending.requestedAt).toLocaleDateString("az")} • {pending.receiptNo}
              </p>
              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">Çek qeydi</label>
                <textarea
                  value={receiptNote}
                  onChange={(e) => setReceiptNote(e.target.value)}
                  maxLength={500}
                  rows={2}
                  className={`${inputCls} resize-none bg-white/80`}
                  placeholder="məs. 12.12.2026 tarixində köçürmə etdim, çek əlavə olunub"
                />
              </div>
              <Button className="mt-3" variant="orange" loading={receiptBusy} onClick={submitReceipt} disabled={receiptDone}>
                <FileCheck2 size={16} aria-hidden /> {receiptDone ? "Çek göndərildi" : "Çek göndərdim"}
              </Button>
              {receiptDone && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-green-700">
                  <CheckCircle2 size={13} aria-hidden /> Qeyd göndərildi — Super Admin təsdiqi gözlənilir.
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Gözləyən çek yoxdur. Paket seçib «Ödəniş məlumatı al» düyməsini basın.
            </p>
          )}
        </div>
      </div>

      {/* Limit istifadəsi */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Limit istifadəsi</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>Aktiv elan/tur</span>
              <span className={listingPct >= 80 ? "text-orange-600" : "text-slate-700"}>
                {data.limits.usedActiveListings} / {data.limits.maxActiveListings ?? "∞"}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${listingPct >= 80 ? "bg-orange-500" : "bg-green-700"}`} style={{ width: `${data.limits.maxActiveListings ? listingPct : 8}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>İşçi (staff) hesabı</span>
              <span className="text-slate-700">{data.limits.usedStaff} / {data.limits.maxStaff ?? "∞"}</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${data.limits.maxStaff ? Math.min(100, (data.limits.usedStaff / data.limits.maxStaff) * 100) : 10}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Paket seçimi */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">Paket seçin və ödəniş məlumatı alın</h2>
        <p className="mt-1 text-xs text-slate-500">
          Qiymətlər Rust <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">pricing_plans</code> konfiqurasiyasından gəlir — bütün səhifələrdə eynidir.
        </p>
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          {data.plans.map((p) => {
            const current = sub?.planCode === p.code;
            const pendingSame = pending?.planCode === p.code;
            const accent = p.popular || p.code.includes("PRO") || p.code.includes("VIP");
            return (
              <div key={p.code} className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${accent ? "border-orange-500 ring-2 ring-orange-500/30" : "border-slate-200"}`}>
                {p.tag && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 px-3 py-1 text-[10px] font-bold text-white">{p.tag}</span>}
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
                  {current && <Badge tone="green">Cari</Badge>}
                </div>
                <p className="mt-3 text-3xl font-extrabold text-slate-900">
                  {p.monthlyPrice} AZN<span className="text-sm font-medium text-slate-400">/ay</span>
                </p>
                <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-[11px] font-bold text-green-700 ring-1 ring-green-500/20">
                  + {p.perLeadQapik} qəpik / yönləndirilən müştəri
                </span>
                <ul className="mt-4 flex-1 space-y-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-green-700" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-5"
                  full
                  variant={accent ? "orange" : current ? "secondary" : "primary"}
                  loading={busyPlan === p.code}
                  disabled={pendingSame}
                  onClick={() => requestPayment(p)}
                >
                  <MailCheck size={15} aria-hidden />
                  {pendingSame ? "Sorğu gözləyir" : current ? "Yenilə — ödəniş məlumatı al" : "Ödəniş məlumatı al"}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tarixçə */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">30 günlük təsdiqlərin tarixçəsi</h2>
          <p className="mt-0.5 text-xs text-slate-500">Hər təsdiq 30 günlük aktivlik yazır — tarix, paket, məbləğ və status.</p>
        </div>
        {data.payments.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Hələ ödəniş qeydi yoxdur.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-bold text-slate-500">
                  <th className="px-5 py-3">Tarix</th>
                  <th className="px-5 py-3">Paket</th>
                  <th className="px-5 py-3">Məbləğ</th>
                  <th className="px-5 py-3">Qəbz / sorğu</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.payments.map((p) => {
                  const st = PAYMENT_STATUS[p.status] ?? { label: p.status, tone: "slate" as const };
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 text-xs text-slate-500">{new Date(p.confirmedAt ?? p.paidAt).toLocaleDateString("az")}</td>
                      <td className="px-5 py-3 font-semibold text-slate-800">{p.planName}</td>
                      <td className="px-5 py-3 font-bold text-slate-800">{fmtAzn(p.amountAzn)}</td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-500">{p.receiptNo}</td>
                      <td className="px-5 py-3"><Badge tone={st.tone}>{st.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sorğu göndərildi modalı */}
      <Modal open={!!requestResult} onClose={() => setRequestResult(null)} title="Ödəniş sorğusu göndərildi">
        {requestResult && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
                <Banknote size={26} aria-hidden />
              </div>
            </div>
            <p className="text-center text-lg font-bold text-slate-900">{requestResult.planName}</p>
            <p className="text-center text-sm text-slate-500">{fmtAzn(requestResult.amountAzn)} • 30 gün • {requestResult.receiptNo}</p>
            <div className="rounded-xl bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-800">
              Qoshul komandası bank kartı məlumatlarını rəsmi e-poçtla göndərəcək. Köçürməni etdikdən sonra
              çekinizi həmin e-poçta cavab olaraq göndərin və ya paneldəki «Çek göndərdim» formasını istifadə edin.
              Status təsdiqənə qədər <strong>«Çek yoxlanılır (Təsdiq gözləyir)»</strong> qalır.
            </div>
            <Button full onClick={() => setRequestResult(null)}>Anladım</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
