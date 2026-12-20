"use client";

// İctimai QR Check-in — müştəri tərəfindən gəliş təsdiqi.
// Token Rust servisində yoxlanılır; qeyd orada saxlanır və partnyor panelində canlı görünür.

import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, MapPin, ShieldCheck, Smartphone, UserCheck } from "lucide-react";
import { QosulLogo } from "@/components/ui/Logo";

export function CheckinConfirmClient({
  token,
  partnerName,
  partnerType,
}: {
  token: string;
  partnerName: string;
  partnerType: string;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [already, setAlready] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Ad və soyadınızı yazın.");
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/media/checkin/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: name.trim(), phone: phone.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Təsdiq alınmadı — bir azdan yenidən cəhd edin.");
      }
      setAlready(!!data.already);
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Xəta baş verdi.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-center gap-2.5">
          <span className="rounded-2xl bg-white/80 p-1 shadow-sm ring-1 ring-black/5">
            <QosulLogo size={40} />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">Qoshul</span>
        </div>

        <div className="glass-strong rounded-[2rem] p-7 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
              <MapPin size={24} aria-hidden />
            </span>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.18em] text-green-700">
              {partnerType === "TOUR" ? "Tur şirkəti" : "Məkan"} • QR Check-in
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900">{partnerName}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Qoshul tətbiqi ilə bu məkandakı tədbirə və ya qrupa qoşulmusunuzsa, gəlişinizi təsdiqləyin.
            </p>
          </div>

          {status === "done" ? (
            <div className="mt-6 text-center">
              <CheckCircle2 size={44} className="mx-auto text-green-600" aria-hidden />
              <h2 className="mt-3 font-display text-xl font-extrabold text-slate-900">Gəlişiniz təsdiqləndi</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {already ? "Bu ad ilə son 1 dəqiqə ərzində təsdiq artıq qeydə alınıb." : "Adınız partnyor panelində canlı siyahıya düşdü."}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3.5 py-1.5 text-xs font-bold text-green-700 ring-1 ring-green-500/20">
                <UserCheck size={13} aria-hidden /> QR ilə gəldi
              </div>
              <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
                İndi məkana daxil ola bilərsiniz. Təsdiq partnyor panelində real vaxtda görünür.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Ad, soyad <span className="text-red-600">*</span>
                </span>
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Adınızı yazın"
                  className="w-full rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-inner transition focus:border-green-500/60 focus:bg-white/90 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Telefon (istəyə bağlı)</span>
                <input
                  type="tel"
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+994 50 000 00 00"
                  className="w-full rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-inner transition focus:border-green-500/60 focus:bg-white/90 focus:outline-none"
                />
              </label>

              {status === "error" && (
                <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-500/20">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={status === "sending"}
                className="btn-liquid sheen relative inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === "sending" ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden /> Təsdiqlənir...
                  </>
                ) : (
                  <>
                    <UserCheck size={16} aria-hidden /> Gəlişi təsdiqlə
                  </>
                )}
              </button>

              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
                <ShieldCheck size={13} className="mt-0.5 shrink-0 text-green-600" aria-hidden />
                Bu QR kodu yalnız «{partnerName}» üçündür. Məlumatınız gəliş təsdiqindən başqa məqsədlə istifadə olunmur.
              </p>
            </form>
          )}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
          <Smartphone size={12} aria-hidden /> Qoshul tətbiqi ilə oxudunuz •{" "}
          <a href="/" className="inline-flex items-center gap-1 font-semibold text-green-700 hover:underline">
            <ArrowLeft size={11} aria-hidden /> Ana səhifə
          </a>
        </p>
      </div>
    </main>
  );
}
