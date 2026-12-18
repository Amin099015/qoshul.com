import Link from "next/link";
import { QosulLogo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/constants";

// Şüşə footer — orijinal loqo ilə.
export function PublicFooter() {
  return (
    <footer className="relative mt-24 pb-10">
      <div className="glass mx-auto max-w-6xl rounded-[2rem] px-6 py-10 sm:px-10">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="rounded-2xl bg-white/80 p-1 shadow-sm ring-1 ring-black/5">
                <QosulLogo size={36} />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">Qoşul</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-500">
              Yerli məkanlar və turizm xidmətlərini bir araya gətirən hiper-yerli platforma.
              Veb — bizneslər üçün idarəetmə mərkəzi, mobil tətbiq — istifadəçilər üçün qoşulma yeri.
            </p>
            <p className="mt-4 rounded-2xl bg-white/60 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500 ring-1 ring-white/70">
              Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Vitrin</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-500">
              <li><Link className="transition hover:text-green-700" href="/partnyorlar">Partnyorlar</Link></li>
              <li><Link className="transition hover:text-green-700" href="/mekanlar">Məkanlar</Link></li>
              <li><Link className="transition hover:text-green-700" href="/turlar">Turlar</Link></li>
              <li><Link className="transition hover:text-green-700" href="/qiymetler">Qiymətlər</Link></li>
              <li><Link className="transition hover:text-green-700" href="/qeydiyyat">Partnyor ol</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Mobil tətbiq</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-500">
              <li>
                <a href={BRAND.appStoreUrl} className="transition hover:text-green-700" target="_blank" rel="noopener noreferrer">
                  App Store-dan yüklə
                </a>
              </li>
              <li>
                <a href={BRAND.playStoreUrl} className="transition hover:text-green-700" target="_blank" rel="noopener noreferrer">
                  Google Play-dən yüklə
                </a>
              </li>
              <li className="pt-1 text-xs leading-relaxed text-slate-400">B2C istifadəçi təcrübəsi mobil tətbiqdədir.</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/70 pt-6 text-xs text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} Qoşul. Bütün hüquqlar qorunur.</span>
          <span>Məkanlar və tur şirkətləri üçün B2B idarəetmə platforması.</span>
        </div>
      </div>
    </footer>
  );
}
