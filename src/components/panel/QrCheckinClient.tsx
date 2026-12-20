"use client";

// QR Check-in lövhəsi — /panel/qr
// FREE-RIDER QORUMASI: partnyor öz sabit, unikal QR kodunu çap edir / yükləyir.
// Müştəri (Qoshul mobil tətbiqi) QR-i oxuyur və gəlişi təsdiqləyir.
// Panel yalnız canlı təsdiqlənən müştərilərin siyahısını və sayını real vaxtda göstərir.
// Token və gəliş qeydləri 100% Rust (qosul-media) tərəfində saxlanılır.

import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  BusFront,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
  UserCheck,
  Users,
} from "lucide-react";
import { Alert, Button } from "@/components/ui/kit";

interface Arrival {
  id: string;
  name: string;
  phone: string | null;
  at: number;
}

interface CheckinState {
  token: string;
  qrPayload: string;
  arrivals: Arrival[];
  partner: { name: string | null; type: string | null };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): number {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

export function QrCheckinClient() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [state, setState] = useState<CheckinState | null>(null);
  const [qrKey, setQrKey] = useState(0);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [busy, setBusy] = useState<"print" | "png" | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const flash = (tone: "success" | "error", text: string) => {
    setNotice({ tone, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const load = useCallback(async () => {
    const res = await fetch("/api/media/checkin", { cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "QR məlumatları alına bilmədi.");
      return null;
    }
    setState(data as CheckinState);
    setLastSync(new Date());
    return data as CheckinState;
  }, []);

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [load]);

  // Canlı siyahı — hər 3 saniyədə yenilənir (yalnız arrivals, QR yenidən yüklənmir)
  useEffect(() => {
    if (!state) return;
    const id = setInterval(async () => {
      const res = await fetch("/api/media/checkin", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setState((prev) =>
          prev
            ? {
                ...prev,
                arrivals: data.arrivals ?? prev.arrivals,
                partner: data.partner ?? prev.partner,
              }
            : prev
        );
        setLastSync(new Date());
      }
    }, 3000);
    return () => clearInterval(id);
  }, [state?.token]);

  async function fetchSvg(): Promise<string> {
    const res = await fetch(`/api/media/checkin/qr.svg?k=${qrKey}`, { cache: "no-store" });
    if (!res.ok) throw new Error("QR yüklənmədi");
    return res.text();
  }

  async function printCard() {
    if (!state) return;
    setBusy("print");
    try {
      const svg = await fetchSvg();
      const partnerName = state.partner?.name ?? "Qoshul partnyoru";
      const w = window.open("", "_blank", "width=980,height=1180");
      if (!w) {
        flash("error", "Pop-up pəncərəsi açıla bilmədi — brauzer icazəsini yoxlayın.");
        return;
      }
      w.document.write(`<!doctype html><html lang="az"><head><meta charset="utf-8"><title>${escapeHtml(partnerName)} — QR Check-in</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #fff; font-family: Arial, Helvetica, sans-serif; }
  .card { width: 100%; max-width: 640px; padding: 40px 44px; text-align: center; }
  .brand { display: inline-flex; align-items: center; gap: 10px; font-size: 28px; font-weight: 800; color: #15803d; letter-spacing: -0.02em; }
  .brand span { display: inline-flex; width: 40px; height: 40px; border-radius: 12px; background: #15803d; color: #fff; align-items: center; justify-content: center; font-size: 22px; }
  h1 { margin: 18px 0 6px; font-size: 30px; color: #0f172a; }
  .sub { color: #64748b; font-size: 15px; }
  .qr { width: 100%; max-width: 440px; margin: 26px auto 18px; border: 2px dashed #cbd5e1; border-radius: 22px; padding: 14px; background: #fff; }
  .qr svg { width: 100%; height: auto; display: block; }
  .note { font-size: 13px; line-height: 1.55; color: #475569; max-width: 460px; margin: 0 auto; }
  .foot { margin-top: 22px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; }
  @media print { body { background: #fff; } .no-print { display: none; } }
</style></head><body>
<div class="card">
  <div class="brand"><span>Q</span> Qoshul</div>
  <h1>${escapeHtml(partnerName)}</h1>
  <div class="sub">Gəliş təsdiqi üçün sabit QR kodu</div>
  <div class="qr">${svg}</div>
  <p class="note">Qoshul tətbiqi ilə bu məkandakı tədbirə və ya qrupa qoşulan müştərilər öz telefonlarındakı skanerlə bu QR kodu oxudaraq gəlişlərini təsdiqləyir.</p>
  <div class="foot">QR kodu sabitdir və yalnız bu partnyora aiddir • Qoshul</div>
</div>
<script>window.onload=function(){setTimeout(function(){window.print()},350)}<\/script>
</body></html>`);
      w.document.close();
      flash("success", "Çap pəncərəsi açıldı — PDF olaraq yadda saxlaya bilərsiniz.");
    } catch {
      flash("error", "Çap hazırlana bilmədi.");
    } finally {
      setBusy(null);
    }
  }

  async function downloadCard() {
    if (!state) return;
    setBusy("png");
    try {
      const svg = await fetchSvg();
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("QR şəkli yüklənmədi"));
        img.src = url;
      });

      const W = 1080;
      const H = 1500;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas hazır deyil");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Yaşıl başlıq zolağı
      ctx.fillStyle = "#15803D";
      ctx.fillRect(0, 0, W, 210);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 58px Arial, Helvetica, sans-serif";
      ctx.fillText("Qoshul", 64, 92);
      ctx.font = "500 24px Arial, Helvetica, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillText("Gəliş təsdiqi • QR Check-in", 64, 140);

      ctx.fillStyle = "#0f172a";
      ctx.font = "800 44px Arial, Helvetica, sans-serif";
      ctx.fillText((state.partner?.name ?? "Qoshul partnyoru").slice(0, 34), 64, 290);
      ctx.fillStyle = "#64748b";
      ctx.font = "500 24px Arial, Helvetica, sans-serif";
      ctx.fillText(state.partner?.type === "TOUR" ? "Tur şirkəti" : "Məkan", 64, 328);

      const qrSize = 720;
      const qx = (W - qrSize) / 2;
      const qy = 380;
      ctx.drawImage(img, qx, qy, qrSize, qrSize);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4;
      ctx.strokeRect(qx - 18, qy - 18, qrSize + 36, qrSize + 36);

      ctx.fillStyle = "#334155";
      ctx.font = "500 26px Arial, Helvetica, sans-serif";
      wrapText(
        ctx,
        "Qoshul tətbiqi ilə bu məkandakı tədbirə və ya qrupa qoşulan müştərilər öz telefonlarındakı skanerlə bu QR kodu oxudaraq gəlişlərini təsdiqləyir.",
        110,
        1180,
        860,
        38
      );

      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 20px Arial, Helvetica, sans-serif";
      ctx.fillText(`QR kodu sabitdir və yalnız bu partnyora aiddir • ${state.token.slice(0, 8)}…`, 110, 1330);

      ctx.strokeStyle = "#15803D";
      ctx.lineWidth = 6;
      ctx.roundRect(18, 18, W - 36, H - 36, 44);
      ctx.stroke();

      const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!out) throw new Error("PNG yaradıla bilmədi");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(out);
      a.download = `qosul-checkin-${state.token.slice(0, 8)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      URL.revokeObjectURL(url);
      flash("success", "Masaüstü kart PNG olaraq yükləndi.");
    } catch {
      flash("error", "PNG yüklənmədi — brauzer şəkil emalını dəstəkləmir.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(state.qrPayload);
      flash("success", "Check-in linki kopyalandı.");
    } catch {
      flash("error", "Link kopyalana bilmədi.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="glass-strong rounded-3xl px-10 py-8 text-center">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-green-700" aria-hidden />
          <p className="text-sm font-semibold text-slate-700">QR lövhəsi hazırlanır…</p>
        </div>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Alert tone="error">{error || "QR məlumatları alınmadı."}</Alert>
        <div className="mt-4 flex justify-center">
          <Button onClick={() => window.location.reload()}>Yenidən cəhd et</Button>
        </div>
      </div>
    );
  }

  const partnerName = state.partner?.name ?? "Qoshul partnyoru";
  const isTour = state.partner?.type === "TOUR";
  const arrivals = state.arrivals ?? [];
  const masked = `••••••••${state.token.slice(-6)}`;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="fixed right-4 top-4 z-[60] max-w-sm">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">QR Check-in lövhəsi</h1>
          <p className="mt-1 text-sm text-slate-500">
            Öz partnyorunuzun sabit, unikal QR kodu — müştəri oxuyur, panel canlı görür.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3.5 py-1.5 text-xs font-bold text-green-700 ring-1 ring-green-200">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" aria-hidden />
          CANLI
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        {/* QR kartı */}
        <section className="glass-strong rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
              {isTour ? <BusFront size={20} aria-hidden /> : <Store size={20} aria-hidden />}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold text-slate-900">{partnerName}</h2>
              <p className="text-xs font-medium text-slate-500">{isTour ? "Tur şirkəti" : "Məkan"} • QR Check-in</p>
            </div>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-800">
              <BadgeCheck size={12} aria-hidden /> Təsdiqlənmiş
            </span>
          </div>

          <div className="mt-6 rounded-[2rem] border border-white/80 bg-white p-5 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.25)]">
            <div className="mx-auto max-w-[420px] overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/checkin/qr.svg?k=${qrKey}`}
                alt={`${partnerName} üçün QR Check-in kodu`}
                className="aspect-square h-auto w-full"
              />
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
              <QrCode size={14} aria-hidden />
              Sabit QR • {masked}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Button onClick={printCard} loading={busy === "print"} variant="primary">
              <Printer size={16} aria-hidden /> Çap et / PDF
            </Button>
            <Button onClick={downloadCard} loading={busy === "png"} variant="orange">
              <Download size={16} aria-hidden /> Kartı yüklə (PNG)
            </Button>
            <Button onClick={copyLink} variant="secondary">
              <ExternalLink size={16} aria-hidden /> Linki kopyala
            </Button>
            <a
              href={state.qrPayload}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Smartphone size={16} aria-hidden /> Telefonda sına
            </a>
          </div>

          <div className="mt-5 rounded-2xl border border-green-200 bg-green-50/80 p-4 text-sm leading-relaxed text-green-900">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-green-700">
              <ShieldCheck size={13} aria-hidden /> Necə işləyir
            </span>
            Qoshul tətbiqi ilə bu məkandakı tədbirə və ya qrupa qoşulan müştərilər öz telefonlarındakı
            skanerlə bu QR kodu oxudaraq gəlişlərini təsdiqləyir.
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Skan edən tərəf müştəridir. Siz panelə heç nə oxumursunuz — gəlişlər aşağıdakı siyahıda real vaxtda görünür.
            QR kodu sabitdir və təhlükəsizlik üçün hər partnyora ayrıca yaradılır.
          </p>
        </section>

        {/* Canlı gəlişlər */}
        <section className="glass-strong flex flex-col rounded-3xl p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Users size={20} className="text-green-700" aria-hidden /> QR ilə gəldi
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Müştəri QR-i oxuyub təsdiqləyən kimi siyahıya düşür.
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-4xl font-extrabold tracking-tight text-green-700">{arrivals.length}</div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">gəliş</div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <Clock size={12} aria-hidden /> Son yeniləmə: {lastSync ? lastSync.toLocaleTimeString("az") : "—"}
            </span>
            <button
              type="button"
              onClick={async () => { await load(); setQrKey((k) => k + 1); }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 hover:text-green-800"
            >
              <RefreshCw size={12} aria-hidden /> Yenilə
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-2 overflow-y-auto" style={{ maxHeight: "470px" }}>
            {arrivals.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-14 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-700 ring-1 ring-green-500/20">
                  <UserCheck size={24} aria-hidden />
                </span>
                <p className="mt-3 text-sm font-bold text-slate-700">Hələ gəliş təsdiqi yoxdur</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                  İlk müştəri QR kodu oxuyub adını yazan kimi burada görünəcək.
                </p>
              </div>
            ) : (
              arrivals.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/80 p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-extrabold text-green-800">
                    {a.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{a.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {a.phone ? `${a.phone} • ` : ""}
                      {new Date(a.at * 1000).toLocaleTimeString("az", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-800">
                    <CheckCircle2 size={11} aria-hidden /> QR ilə gəldi
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            <MapPin size={14} className="mt-0.5 shrink-0 text-orange-500" aria-hidden />
            <span>
              QR kodu çap edib giriş qapısına, masaya və ya bilet köşkünə yerləşdirin. Müştəri telefonla oxuyur,
              siz isə burada canlı sayı görürsünüz.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
