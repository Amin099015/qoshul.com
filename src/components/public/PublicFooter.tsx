import Link from "next/link";
import { QosulLogo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/constants";

// Şüşə footer — 4 sütun: (1) Qoshul loqo + təqdimat, (2) Platforma,
// (3) Dəstək, (4) Hüquqi Məlumatlar və Qaydalar.
export function PublicFooter() {
  return (
    <footer className="relative mt-24 pb-10">
      <div className="glass mx-auto max-w-6xl rounded-[2rem] px-6 py-10 sm:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* (1) Qoshul loqo + qısa təqdimat */}
          <div>
            <div className="flex items-center gap-2.5">
              <span className="rounded-2xl bg-white/80 p-1 shadow-sm ring-1 ring-black/5">
                <QosulLogo size={36} />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">Qoshul</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Yerli məkanlar və turizm şirkətləri üçün vahid B2B idarəetmə mərkəzi.
              Veb — bizneslər üçün panel, mobil tətbiq — istifadəçilər üçün qoşulma yeri.
            </p>
            <p className="mt-4 rounded-2xl bg-white/60 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500 ring-1 ring-white/70">
              Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir.
            </p>
          </div>

          {/* (2) Platforma */}
          <div>
            <h4 className="text-sm font-bold text-slate-900">Platforma</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-500">
              <li><Link className="transition hover:text-green-700" href="/turlar">Turlar</Link></li>
              <li><Link className="transition hover:text-green-700" href="/mekanlar">Məkanlar</Link></li>
              <li><Link className="transition hover:text-green-700" href="/qiymetler">Qiymətlər</Link></li>
              <li><Link className="transition hover:text-green-700" href="/haqqimizda">Haqqımızda</Link></li>
            </ul>
          </div>

          {/* (3) Dəstək */}
          <div>
            <h4 className="text-sm font-bold text-slate-900">Dəstək</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-500">
              <li><Link className="transition hover:text-green-700" href="/faq">FAQ & Əlaqə</Link></li>
              <li><Link className="transition hover:text-green-700" href="/qeydiyyat">Partnyor ol</Link></li>
              <li><Link className="transition hover:text-green-700" href="/giris">Panelə giriş</Link></li>
              <li><Link className="transition hover:text-green-700" href="/faq#contact">Əlaqə və Dəstək</Link></li>
            </ul>
          </div>

          {/* (4) Hüquqi Məlumatlar və Qaydalar */}
          <div>
            <h4 className="text-sm font-bold text-slate-900">Hüquqi Məlumatlar və Qaydalar</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-500">
              <li><Link className="transition hover:text-green-700" href="/qaydalar">İstifadə Şərtləri və Qaydalar</Link></li>
              <li><Link className="transition hover:text-green-700" href="/mexfilik">Məxfilik Siyasəti</Link></li>
              <li><Link className="transition hover:text-green-700" href="/muqavile">Partnyorluq və Abunəlik Şərtləri</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/70 pt-6 text-xs text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} Qoshul. Bütün hüquqlar qorunur.</span>
          <span className="flex items-center gap-1.5">
            Məkanlar və tur şirkətləri üçün B2B idarəetmə platforması ·
            <a href={BRAND.appStoreUrl} className="transition hover:text-green-700" target="_blank" rel="noopener noreferrer">Mobil tətbiq (B2C)</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
