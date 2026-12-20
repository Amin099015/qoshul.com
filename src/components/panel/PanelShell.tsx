"use client";

// PanelShell — B2B İdarəetmə Mərkəzi görünüşü: sol menyu (aktiv element yaşıl fon),
// bildirişlər narıncı, üst panel. SUSPENDED partnyor yalnız Abunəlik bölməsini görür.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bus,
  CreditCard,
  Images,
  LayoutDashboard,
  Menu,
  QrCode,
  Settings,
  Users,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { QosulLogo } from "@/components/ui/Logo";

interface Props {
  partner: { name: string; type: "VENUE" | "TOUR"; status: string };
  user: { fullName: string; email: string };
  suspended: boolean;
  children: React.ReactNode;
}

interface PanelNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const TOUR_ITEMS: PanelNavItem[] = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard },
  { href: "/panel/turlar", label: "Tur & Avtobus", icon: Bus },
  { href: "/panel/rezervasiyalar", label: "Rezervasiyalar", icon: Ticket },
  { href: "/panel/qr", label: "QR Check-in", icon: QrCode },
  { href: "/panel/profil", label: "Profil və Media", icon: Images },
  { href: "/panel/abunelik", label: "Abunəlik & Ödənişlər", icon: CreditCard },
  { href: "/panel/isciler", label: "İşçilər", icon: Users },
  { href: "/panel/ayarlar", label: "Ayarlar", icon: Settings },
];

const VENUE_ITEMS: PanelNavItem[] = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard },
  { href: "/panel/mekan", label: "Məkan & Masa", icon: UtensilsCrossed },
  { href: "/panel/rezervasiyalar", label: "Rezervasiyalar", icon: Ticket },
  { href: "/panel/qr", label: "QR Check-in", icon: QrCode },
  { href: "/panel/profil", label: "Profil və Media", icon: Images },
  { href: "/panel/abunelik", label: "Abunəlik & Ödənişlər", icon: CreditCard },
  { href: "/panel/isciler", label: "İşçilər", icon: Users },
  { href: "/panel/ayarlar", label: "Ayarlar", icon: Settings },
];

export function PanelShell({ partner, user, suspended, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = partner.type === "TOUR" ? TOUR_ITEMS : VENUE_ITEMS;
  // SUSPENDED: yalnız Abunəlik + Profil görünür (Bölmə 6.1 #4)
  const allowedSuspended = ["/panel/abunelik", "/panel/ayarlar"];
  const visibleItems = suspended ? items.filter((i) => allowedSuspended.includes(i.href)) : items;

  // Bloklanan partnyor yalnız /panel/abunelik ekranını görür.
  useEffect(() => {
    if (suspended && !allowedSuspended.some((h) => pathname.startsWith(h))) {
      router.replace("/panel/abunelik");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suspended, pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/giris");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sol yan menyu */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <Link href="/panel" className="flex items-center gap-2.5">
            <span className="rounded-xl bg-white p-0.5 ring-1 ring-slate-200">
              <QosulLogo size={32} />
            </span>
            <span className="font-display text-lg font-extrabold text-slate-900">Qoshul</span>
          </Link>
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-600">Biznes</span>
        </div>

        <div className="border-b border-slate-100 px-5 py-4">
          <p className="truncate text-sm font-bold text-slate-900">{partner.name}</p>
          <p className="mt-0.5 text-xs text-slate-400">
            {partner.type === "TOUR" ? "Tur şirkəti paneli" : "Məkan paneli"}
            {suspended && <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">Dayandırılıb</span>}
          </p>
        </div>

        <nav className="space-y-1 p-3" aria-label="Panel menyusu">
          {visibleItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/panel" && pathname.startsWith(item.href));
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-green-100 text-green-800 ring-1 ring-green-200" // aktiv: yaşıl fon + tünd yaşıl mətn
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span aria-hidden className="text-slate-500">
                  <ItemIcon size={16} strokeWidth={2} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-slate-200 p-4">
          <div className="mb-3 rounded-xl bg-slate-50 p-3">
            <p className="truncate text-xs font-bold text-slate-700">{user.fullName}</p>
            <p className="truncate text-[11px] text-slate-400">{user.email}</p>
          </div>
          <button onClick={logout} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-600">
            Çıxış
          </button>
        </div>
      </aside>

      {menuOpen && <div className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden" onClick={() => setMenuOpen(false)} aria-hidden />}

      {/* Əsas hissə */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-8">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menyu">
            <Menu size={22} aria-hidden />
          </button>
          <p className="hidden text-sm font-semibold text-slate-500 lg:block">
            Veb ↔ Mobil tətbiq — vahid baza, real vaxt sinxron
          </p>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-[11px] font-semibold text-green-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" /> Baza bağlıdır
            </span>
          </div>
        </header>

        {suspended && (
          <div className="border-b border-orange-200 bg-orange-50 px-4 py-3 text-center text-sm font-semibold text-orange-700 lg:px-8">
            Partnyorunuz dayandırılıb — yeni tur/elan yaratmaq və vitrində görünmək bloklandı. Yalnız abunəlik bölməsi açıqdır.
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
