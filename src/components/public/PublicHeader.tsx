"use client";

import Link from "next/link";
import { useState } from "react";
import { QosulWordmark } from "@/components/ui/Logo";

// Bölmə 3.1 — Üst Naviqasiya. QEYD: B2C elementləri (səbət, axtarış, profil) QADAĞANDIR.
const NAV = [
  { href: "/partnyorlar", label: "Partnyorlar" },
  { href: "/turlar", label: "Turlar" },
  { href: "/mekanlar", label: "Məkanlar" },
  { href: "/#nece-isleyir", label: "Necə işləyir?" },
  { href: "/qiymetler", label: "Qiymətlər" },
  { href: "/#faq", label: "FAQ" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="Qoşul ana səhifə">
            <QosulWordmark />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Əsas menyu">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link href="/giris" className="rounded-xl border-2 border-orange-500 px-4 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-50">
              Admin panelə giriş
            </Link>
            <Link href="/qeydiyyat" className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800">
              Partnyor ol
            </Link>
          </div>

          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Menyunu aç/bağla"
            aria-expanded={open}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-4">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {n.label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-3">
              <Link href="/giris" onClick={() => setOpen(false)} className="rounded-xl border-2 border-orange-500 px-4 py-2.5 text-center text-sm font-semibold text-orange-600">
                Admin panelə giriş
              </Link>
              <Link href="/qeydiyyat" onClick={() => setOpen(false)} className="rounded-xl bg-green-700 px-4 py-2.5 text-center text-sm font-semibold text-white">
                Partnyor ol
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
