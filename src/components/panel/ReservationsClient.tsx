"use client";

// Rezervasiya Siyahısı və QR Check-in — /panel/rezervasiyalar (Bölmə 7.4)
// Cədvəl + filtrlər + Excel ixracı + QR token ilə status 'İştirak etdi / Gəldi'.
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, CheckCheck, Ticket } from "lucide-react";
import { Button, Alert, inputCls, StatusBadge, Badge, Modal } from "@/components/ui/kit";
import { RESERVATION_SOURCES, STATUS_LABELS } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

interface ResRow {
  id: string; targetTitle: string; seatNumber: number | null;
  customerName: string; customerPhone: string | null; source: string; status: string;
  checkedInAt: string | null; qrToken: string; createdAt: string;
}

export function ReservationsClient() {
  const [rows, setRows] = useState<ResRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [token, setToken] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [checkedInfo, setCheckedInfo] = useState<ResRow | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  async function checkin(qrToken: string) {
    setMsg(null);
    const res = await fetch("/api/partner/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrToken }),
    });
    const d = await res.json();
    if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Check-in alınmadı." }); return null; }
    setMsg({ ok: true, text: d.already ? d.message ?? "Artıq oxudulub." : `${d.reservation.customerName} — status «İştirak etdi / Gəldi» oldu.` });
    if (d.reservation) setCheckedInfo({ ...d.reservation, qrToken, targetTitle: "", createdAt: "", source: "APP" } as ResRow);
    load();
    return d.reservation;
  }

  // Kamera skaneri — BarcodeDetector (Chrome/Edge) varsa işləyir, yoxsa manual token.
  async function startScan() {
    setScanError("");
    const BD = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
    if (!BD || !navigator.mediaDevices?.getUserMedia) {
      setScanError("Bu brauzer kamera ilə QR oxumağı dəstəkləmir — aşağıdakı sahədən QR token-i əl ilə daxil edin.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = new BD({ formats: ["qr_code"] });
      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0 && codes[0].rawValue) {
            stopScan();
            await checkin(codes[0].rawValue.trim());
            return;
          }
        } catch { /* frame skip */ }
        rafRef.current = requestAnimationFrame(() => void tick());
      };
      rafRef.current = requestAnimationFrame(() => void tick());
    } catch {
      setScanError("Kameraya giriş rədd edildi — QR token-i əl ilə daxil edin.");
    }
  }

  function stopScan() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  useEffect(() => () => stopScan(), []);

  const todayCount = rows.filter((r) => new Date(r.createdAt).toDateString() === new Date().toDateString()).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Rezervasiyalar & QR Check-in</h1>
          <p className="mt-1 text-sm text-slate-500">İştirakçı siyahısı, filtrlər, QR oxuyucu və status dəyişmə — App-dən gələnlər dərhal burada.</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/partner/reservations/export?format=xlsx" className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-800">Excel (.xlsx) yüklə</a>
          <a href="/api/partner/reservations/export?format=csv" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">CSV</a>
        </div>
      </div>

      {msg && <Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert>}

      {/* QR Check-in bloku */}
      <div className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">QR Check-in oxuyucu</h2>
          <p className="mt-1 text-xs text-slate-500">Tədbir/tur günü istifadəçinin tətbiqdəki QR biletini oxudun — status avtomatik «İştirak etdi / Gəldi» olur.</p>
          <div className="mt-4 flex gap-2">
            <input className={`${inputCls} font-mono`} placeholder="QR token (məs. 3f2a9c...)" value={token} onChange={(e) => setToken(e.target.value.trim())} onKeyDown={(e) => { if (e.key === "Enter" && token) checkin(token); }} />
            <Button onClick={() => token && checkin(token)} disabled={!token}>Oxu →</Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {!scanning ? (
              <Button variant="secondary" size="sm" onClick={() => { setScanning(true); startScan(); }}><Camera size={14} aria-hidden /> Kamera ilə skan et</Button>
            ) : (
              <Button variant="danger" size="sm" onClick={stopScan}>Skanı dayandır</Button>
            )}
            <span className="text-xs text-slate-400">{scanError || "Brauzer dəstəkləyirsə kamera açılır; əks halda token-i əl ilə yazın."}</span>
          </div>
        </div>
        <div className="flex items-center justify-center">
          <div className="w-full max-w-xs overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
            <video ref={videoRef} className={`h-44 w-full object-cover ${scanning ? "" : "hidden"}`} playsInline muted />
            {!scanning && (
              <div className="flex h-44 flex-col items-center justify-center text-center text-slate-400">
                <Ticket size={30} strokeWidth={1.6} className="text-slate-300" aria-hidden />
                <p className="mt-2 px-4 text-xs">İştirakçı tətbiqdəki QR biletini göstərin — kamera oxuyacaq</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filtrlər */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} min-w-[170px]`}>
            <option value="">Hamısı</option>
            <option value="CONFIRMED">Təsdiqləndi</option>
            <option value="CHECKED_IN">İştirak etdi / Gəldi</option>
            <option value="CANCELLED">Ləğv edildi</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Mənbə</label>
          <select value={source} onChange={(e) => setSource(e.target.value)} className={`${inputCls} min-w-[150px]`}>
            <option value="">Hamısı</option>
            <option value="APP">Qoşul App</option>
            <option value="OFFLINE">Oflayn</option>
          </select>
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-500">Axtarış (ad / telefon)</label>
          <input className={inputCls} placeholder="məs. Əli və ya 050..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">Bu gün: {todayCount}</span>
      </div>

      {/* Cədvəl */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-500">
                <th className="px-4 py-3">Rezervasiya ID</th>
                <th className="px-4 py-3">İştirakçı adı</th>
                <th className="px-4 py-3">Tur / Masa / Oturacaq</th>
                <th className="px-4 py-3">Tarix / saat</th>
                <th className="px-4 py-3">Mənbə</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Check-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">Yüklənir...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">Rezervasiya tapılmadı — filtrləri dəyişin.</td></tr>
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
                    <td className="px-4 py-3 text-right">
                      {r.status === "CONFIRMED" ? (
                        <button onClick={() => checkin(r.qrToken)} className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-800"><Check size={12} strokeWidth={3} aria-hidden /> Gəldi</button>
                      ) : r.status === "CHECKED_IN" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700"><Check size={12} strokeWidth={3} aria-hidden />{r.checkedInAt ? ` ${new Date(r.checkedInAt).toLocaleTimeString("az")}` : ""}</span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Check-in nəticə modalı */}
      <Modal open={!!checkedInfo} onClose={() => setCheckedInfo(null)} title="Bilet oxundu — İştirak etdi / Gəldi">
        {checkedInfo && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
                <CheckCheck size={28} aria-hidden />
              </div>
            </div>
            <p className="text-center text-lg font-bold text-slate-900">{checkedInfo.customerName}</p>
            {checkedInfo.seatNumber && <p className="text-center text-sm text-slate-500">Oturacaq / Masa №{checkedInfo.seatNumber}</p>}
            <div className="mt-2 rounded-xl bg-blue-50 px-3 py-2 text-center text-xs text-blue-700">
              Rezervasiya siyahısında status dərhal yeniləndi — tətbiqlə eyni bazadan oxunur.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
