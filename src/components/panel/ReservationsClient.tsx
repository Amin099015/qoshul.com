"use client";

// Rezervasiya Siyahısı — /panel/rezervasiyalar
// Qeyd: köhnə kamera/QR oxuyucu ləğv edilib. Check-in artıq müştəri tərəfindən
// partnyorun sabit QR kodu ilə həyata keçir (/panel/qr). Burada yalnız siyahı və statuslar var.
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, QrCode } from "lucide-react";
import { inputCls, StatusBadge, Badge } from "@/components/ui/kit";
import { RESERVATION_SOURCES, STATUS_LABELS } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

interface ResRow {
  id: string; targetTitle: string; seatNumber: number | null;
  customerName: string; customerPhone: string | null; source: string; status: string;
  checkedInAt: string | null; createdAt: string;
}

export function ReservationsClient() {
  const [rows, setRows] = useState<ResRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (source) p.set("source", source);
    if (q) p.set("q", q);
    const res = await fetch(`/api/partner/reservations?${p.toString()}`, { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    setRows(Array.isArray(d) ? d : []);
    setLoading(false);
  }, [status, source, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const todayCount = rows.filter((r) => new Date(r.createdAt).toDateString() === new Date().toDateString()).length;
  const checkedCount = rows.filter((r) => r.status === "CHECKED_IN").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Rezervasiyalar</h1>
          <p className="mt-1 text-sm text-slate-500">
            İştirakçı siyahısı, filtrlər və statuslar — rezervasiyalar tətbiqlə eyni bazadan oxunur.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/panel/qr"
            className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-800 transition hover:bg-green-100"
          >
            <QrCode size={16} aria-hidden /> QR Check-in lövhəsi
          </a>
          <a href="/api/partner/reservations/export?format=xlsx" className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-800">Excel (.xlsx) yüklə</a>
          <a href="/api/partner/reservations/export?format=csv" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">CSV</a>
        </div>
      </div>

      {/* Yeni Check-in modeli */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-green-200 bg-gradient-to-r from-green-50 to-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700">
            <QrCode size={20} aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">QR Check-in artıq müştəri tərəfindən edilir</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
              Kamera ilə bilet oxutma ləğv edilib. Partnyorun sabit QR kodu giriş nöqtəsinə yerləşdirilir —
              müştəri telefonla oxuyur və gəlişi təsdiqləyir. Canlı siyahı QR Check-in lövhəsində görünür.
            </p>
          </div>
        </div>
        <a
          href="/panel/qr"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-green-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-green-800"
        >
          Lövhəni aç <ArrowRight size={13} aria-hidden />
        </a>
      </div>

      {/* Filtrlər */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} min-w-[170px]`}>
            <option value="">Hamısı</option>
            <option value="CONFIRMED">Təsdiqləndi</option>
            <option value="CHECKED_IN">İştirak etdi / Gəldi</option>
            <option value="CANCELLED">Ləğv edilib</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Mənbə</label>
          <select value={source} onChange={(e) => setSource(e.target.value)} className={`${inputCls} min-w-[150px]`}>
            <option value="">Hamısı</option>
            <option value="APP">Qoshul App</option>
            <option value="OFFLINE">Oflayn</option>
          </select>
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-500">Axtarış (ad / telefon)</label>
          <input className={inputCls} placeholder="məs. Əli və ya 050..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <span className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">Bu gün: {todayCount}</span>
          <span className="rounded-xl bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">Gələn: {checkedCount}</span>
        </div>
      </div>

      {/* Cədvəl */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-500">
                <th className="px-4 py-3">Rezervasiya ID</th>
                <th className="px-4 py-3">İştirakçı adı</th>
                <th className="px-4 py-3">Tur / Masa / Oturacaq</th>
                <th className="px-4 py-3">Tarix / saat</th>
                <th className="px-4 py-3">Mənbə</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">Yüklənir...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">Rezervasiya tapılmadı — filtrləri dəyişin.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.id.slice(0, 8).toUpperCase()}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800">{r.customerName}</span>
                      {r.customerPhone && <span className="block text-xs text-slate-400">{r.customerPhone}</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.targetTitle}{r.seatNumber ? ` — #${r.seatNumber}` : ""}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{fmtDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3"><Badge tone={r.source === "APP" ? "orange" : "slate"}>{RESERVATION_SOURCES[r.source as keyof typeof RESERVATION_SOURCES] ?? r.source}</Badge></td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} label={STATUS_LABELS[r.status] ?? r.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
