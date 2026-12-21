"use client";

// Floating glass navbar — Apple Liquid Glass estetikası: üzən şüşə pill,
// backdrop-blur, nazik parlaq çərçivə. Orijinal loqo <img> ilə sol yuxarıda.
// Menyu: Vitrin • Qiymətlər • FAQ • Haqqımızda (hamısı real route).
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { QosulWordmark } from "@/components/ui/Logo";

const NAV = [
  { href: "/partnyorlar", label: "Vitrin" },
  { href: "/qiymetler", label: "Qiymətlər" },
  { href: "/faq", label: "FAQ & Əlaqə" },
  { href: "/haqqimizda", label: "Haqqımızda" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    // `fixed` + şəffaf kənarlar: header heç bir yer tutmur, hero şəklinin üzərində
    // birbaşa oturur. Yalnız içdəki şüşə pill görünür — ətrafda ağ zolaq/yoxdur.
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        aria-label="Əsas menyu"
        className={`glass-nav mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 rounded-full pl-5 pr-3 transition-all duration-500 ${
          scrolled ? "shadow-[0_18px_50px_-12px_rgba(15,23,42,0.18)]" : ""
        }`}
      >
        {/* Loqo — yalnız "Qoshul" */}
        <Link href="/" aria-label="Qoshul ana səhifə" className="shrink-0 transition-transform duration-300 hover:scale-[1.03]">
          <QosulWordmark size={34} />
        </Link>

        {/* Orta linklər */}
        <div className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-slate-600 transition-all duration-300 hover:bg-white/70 hover:text-slate-900"
            >
              {n.label}
            </Link>
          ))}
        </div>

        {/* Sağ düymələr */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/giris"
            className="btn-glass rounded-full px-4.5 py-2.5 text-sm font-semibold text-slate-700"
          >
            Admin panelə giriş
          </Link>
          <Link
            href="/qeydiyyat"
            className="btn-liquid sheen relative rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            Partnyor ol
          </Link>
        </div>

        {/* Mobil hamburger — lucide-react */}
        <button
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-white/70 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Menyunu aç/bağla"
          aria-expanded={open}
        >
          {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </button>
      </nav>

      {/* Mobil açılan şüşə panel */}
      {open && (
        <div className="glass-strong animate-fade-up mx-auto mt-2 max-w-6xl rounded-3xl p-4 lg:hidden">
          <div className="grid gap-0.5">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-white/70"
              >
                {n.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Link href="/giris" onClick={() => setOpen(false)} className="btn-glass rounded-2xl px-4 py-3 text-center text-sm font-semibold text-slate-700">
              Admin panelə giriş
            </Link>
            <Link href="/qeydiyyat" onClick={() => setOpen(false)} className="btn-liquid rounded-2xl px-4 py-3 text-center text-sm font-semibold text-white">
              Partnyor ol
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
