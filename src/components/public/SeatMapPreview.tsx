"use client";

// Hero-nun canlı şüşə interfeys önizləməsi: avtobus oturacaq xəritəsi +
// Qoşul App-dən gələn rezervasiya bildirişlərinin canlı animasiyası.
import { useEffect, useRef, useState } from "react";

type SeatStatus = "AVAILABLE" | "HOLD" | "BOOKED";
interface Seat { n: number; status: SeatStatus; just?: boolean }
interface Toast { id: number; name: string; seat: number; phase: "in" | "out" }

const INITIAL_BOOKED = [2, 4, 5, 7, 10, 11, 13, 16];
const INITIAL_HOLD = [3];
const NAMES = [
  "Aysel K.", "Rəşad M.", "Günay S.", "Orxan Ə.", "Leyla H.",
  "Natiq C.", "Səbinə V.", "Elçin T.", "Zəhra N.", "Kamran B.",
  "Nurlan A.", "Dilruba F.",
];

function initialSeats(): Seat[] {
  return Array.from({ length: 20 }, (_, i) => ({
    n: i + 1,
    status: INITIAL_BOOKED.includes(i + 1) ? "BOOKED" : INITIAL_HOLD.includes(i + 1) ? "HOLD" : "AVAILABLE",
  }));
}

export function SeatMapPreview() {
  const [seats, setSeats] = useState<Seat[]>(initialSeats);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seatsRef = useRef<Seat[]>(initialSeats());

  useEffect(() => {
    let cycle = 0;
    const iv = window.setInterval(() => {
      cycle++;
      const current = seatsRef.current;
      const available = current.filter((s) => s.status === "AVAILABLE");

      // Xəritə dolub — 9 san. sonra təzədən başlayır
      if (available.length === 0) {
        if (cycle % 3 === 0) {
          const fresh = initialSeats();
          seatsRef.current = fresh;
          setSeats(fresh);
        }
        return;
      }

      const pick = available[Math.floor(Math.random() * available.length)]!.n;
      const next = current.map((s) => (s.n === pick ? { ...s, status: "BOOKED" as SeatStatus, just: true } : s));
      seatsRef.current = next;
      setSeats(next);

      // Canlı bildiriş (toast)
      const toast: Toast = { id: Date.now(), name: NAMES[Math.floor(Math.random() * NAMES.length)]!, seat: pick, phase: "in" };
      setToasts((t) => [...t.slice(-1), toast]);
      window.setTimeout(() => setToasts((t) => t.map((x) => (x.id === toast.id ? { ...x, phase: "out" } : x))), 3600);
      window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== toast.id)), 4100);

      // Pop animasiyası bayrağını təmizlə
      window.setTimeout(() => {
        const cleared = seatsRef.current.map((s) => (s.just ? { ...s, just: false } : s));
        seatsRef.current = cleared;
        setSeats(cleared);
      }, 900);
    }, 3000);
    return () => window.clearInterval(iv);
  }, []);

  const booked = seats.filter((s) => s.status === "BOOKED").length;
  const pct = Math.round((booked / 20) * 100);

  return (
    <div className="relative">
      {/* Əsas şüşə kart — oturacaq xəritəsi */}
      <div className="glass-strong relative overflow-visible rounded-[1.75rem] p-6">
        {/* Başlıq */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold text-slate-900">Qəbələ — Nohur Gölu turu</p>
            <p className="mt-0.5 text-xs text-slate-500">Sprinter · 20 yer · Xəzər Travel</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-1 text-[11px] font-bold text-green-700 ring-1 ring-green-500/20">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-green-500" />
            CANLI
          </span>
        </div>

        {/* Oturacaq grid — 5 sira x 4 yer, dəhlizdən sonra */}
        <div className="mt-5 rounded-2xl bg-white/45 p-3.5 ring-1 ring-white/70">
          <div className="grid grid-cols-[1.6rem_1.6rem_0.9rem_1.6rem_1.6rem] justify-center gap-1.5">
            {/* Sürücü bloku */}
            <div className="col-span-5 mb-1 flex justify-between px-1">
              <span className="rounded-lg bg-slate-400/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-400">Ön</span>
              <span className="rounded-lg bg-slate-400/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-400">Sürücü</span>
            </div>
            {seats.map((s, idx) => (
              <span
                key={s.n}
                className={`
                  ${idx % 4 === 2 ? "col-start-4" : ""}
                  flex h-7 w-full items-center justify-center rounded-lg text-[10px] font-bold transition-all duration-500
                  ${s.status === "AVAILABLE" ? "bg-white/80 text-slate-400 ring-1 ring-green-600/25 hover:ring-green-500/60" : ""}
                  ${s.status === "HOLD" ? "bg-amber-100/90 text-amber-700 ring-1 ring-amber-400/40" : ""}
                  ${s.status === "BOOKED" ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/30" : ""}
                  ${s.just ? "seat-pop" : ""}
                `}
                title={`Yer ${s.n}${s.status === "BOOKED" ? " — rezerv edilib" : s.status === "HOLD" ? " — saxlanılıb" : " — boş"}`}
              >
                {s.n}
              </span>
            ))}
            <span className="col-span-5 mt-1 text-center text-[9px] text-slate-400">Arxa</span>
          </div>
        </div>

        {/* Açar + doluluq */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-md bg-white/80 ring-1 ring-green-600/40" />Boş</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-md bg-amber-200" />Saxlanılıb</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-md bg-gradient-to-br from-orange-500 to-orange-600" />Rezerv (App)</span>
          </div>
          <p className="text-[11px] font-bold text-slate-600">{booked}/20 yer doludur</p>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-green-500 via-emerald-400 to-orange-400 transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Canlı gələn rezervasiya bildirişi — başlığın altında, oturacaq xəritəsinin üstünə üzən */}
      <div className="pointer-events-none absolute -right-3 top-[4.75rem] z-20 flex w-60 flex-col gap-2 sm:-right-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`glass-strong flex items-center gap-3 rounded-2xl px-3.5 py-3 ${t.phase === "in" ? "toast-in" : "toast-out"}`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-green-500/15 ring-1 ring-green-500/25">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold leading-tight text-slate-800">Yeni rezervasiya</p>
              <p className="truncate text-[11px] font-medium text-slate-500">{t.name} · Yer {t.seat} · Qoşul App</p>
            </div>
          </div>
        ))}
      </div>

      {/* Aşağı üzən mini kart — QR check-in */}
      <div className="float-soft-late pointer-events-none absolute -bottom-8 -left-6 z-10 hidden sm:flex sm:items-center sm:gap-2.5 glass-strong rounded-2xl px-4 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/10 ring-1 ring-orange-500/20">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><path d="M14 14h3v3h-3zM19 14h2M14 19h2M18 19h3" /></svg>
        </span>
        <div>
          <p className="text-[11px] font-bold leading-tight text-slate-800">QR check-in təsdiqləndi</p>
          <p className="text-[10px] text-slate-500">Sərnişin yerinə oturdu · 1 dəq öncə</p>
        </div>
      </div>

      {/* Sol orta üzən mini stat */}
      <div className="float-soft pointer-events-none absolute -left-8 top-32 z-10 hidden lg:block glass rounded-2xl px-4 py-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Bu gün</p>
        <p className="font-display text-lg font-extrabold leading-none text-slate-900">{Math.max(booked, 12)} rezervasiya</p>
      </div>
    </div>
  );
}
