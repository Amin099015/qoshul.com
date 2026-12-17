import Link from "next/link";
import { QosulLogo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/constants";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <QosulLogo size={36} />
              <span className="font-display text-lg font-extrabold text-slate-900">Qoşul</span>
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-600">Biznes</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
              Yerli tədbirlər, məkanlar və turizm xidmətlərini bir araya gətirən hiper-yerli platforma.
              Veb — bizneslər üçün idarəetmə mərkəzi, mobil tətbiq — istifadəçilər üçün qoşulma yeri.
            </p>
            <p className="mt-4 rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-700">
              Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Vitrin</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li><Link className="hover:text-green-700" href="/partnyorlar">Partnyorlar və komandaları</Link></li>
              <li><Link className="hover:text-green-700" href="/turlar">Canlı turlar</Link></li>
              <li><Link className="hover:text-green-700" href="/mekanlar">Canlı məkanlar</Link></li>
              <li><Link className="hover:text-green-700" href="/qiymetler">Abunə paketləri</Link></li>
              <li><Link className="hover:text-green-700" href="/qeydiyyat">Partnyor ol</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900">Mobil tətbiq</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <a href={BRAND.appStoreUrl} className="flex items-center gap-2 hover:text-green-700" target="_blank" rel="noopener noreferrer">
                  App Store-dan yüklə
                </a>
              </li>
              <li>
                <a href={BRAND.playStoreUrl} className="flex items-center gap-2 hover:text-green-700" target="_blank" rel="noopener noreferrer">
                  Google Play-dən yüklə
                </a>
              </li>
              <li className="pt-2 text-xs text-slate-400">B2C istifadəçi təcrübəsi mobil tətbiqdədir.</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} Qoşul. Bütün hüquqlar qorunur.</span>
          <span>Tur şirkətləri və məkanlar üçün B2B idarəetmə platforması.</span>
        </div>
      </div>
    </footer>
  );
}
