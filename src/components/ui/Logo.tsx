// Qoşul loqo və maskot komponenti — Bölmə 2.1 qaydalarına uyğun.
// İki səmimi personaj (yaşıl kəşfiyyatçı + narıncı səyahətçi) + mavi xəritə pini.
export function QosulLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Qoşul loqosu"
    >
      {/* Mavi xəritə pini (fon) */}
      <path d="M40 8c-6.6 0-12 5.4-12 12 0 8.4 9.6 18.6 10.8 19.9a1.6 1.6 0 0 0 2.4 0C42.4 38.6 52 28.4 52 20c0-6.6-5.4-12-12-12z" fill="#2563EB" opacity="0.16"/>
      <circle cx="44" cy="18" r="4.4" fill="#2563EB" opacity="0.85"/>

      {/* Sol personaj — yaşıl kəşfiyyatçı (papak + dəftər) */}
      <ellipse cx="24" cy="46" rx="11" ry="12.5" fill="#15803D"/>
      <circle cx="24" cy="34" r="10" fill="#DCFCE7"/>
      {/* gözlər */}
      <circle cx="20.5" cy="32.5" r="1.5" fill="#0F172A"/>
      <circle cx="27.5" cy="32.5" r="1.5" fill="#0F172A"/>
      {/* gülüş */}
      <path d="M20.5 37.5q3.5 3 7 0" stroke="#15803D" strokeWidth="1.6" strokeLinecap="round"/>
      {/* papak (kəşfiyyatçı papağı) */}
      <path d="M13 26c2-6 20-6 22 0l-1 3H14l-1-3z" fill="#166534"/>
      <rect x="13.5" y="27.5" width="21" height="3.4" rx="1.7" fill="#F97316"/>
      {/* qət dəftəri */}
      <rect x="12" y="44" width="9" height="11" rx="1.5" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.4"/>
      <path d="M14.5 47h4M14.5 50h4" stroke="#94A3B8" strokeWidth="1" strokeLinecap="round"/>

      {/* Sağ personaj — narıncı səyahətçi (çantalı + bayraqlı) */}
      <ellipse cx="47" cy="48" rx="11" ry="12" fill="#F97316"/>
      <circle cx="47" cy="37" r="9.5" fill="#FFEDD5"/>
      <circle cx="43.5" cy="35.5" r="1.5" fill="#0F172A"/>
      <circle cx="50.5" cy="35.5" r="1.5" fill="#0F172A"/>
      <path d="M43.5 40.5q3.5 3 7 0" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round"/>
      {/* bayraq */}
      <path d="M55 28v-9" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M55 19l8 2.5-8 2.5z" fill="#15803D"/>
      {/* çanta */}
      <rect x="52" y="44" width="9" height="9" rx="2" fill="#166534"/>
      <path d="M54.5 44v-2.5a2 2 0 0 1 4 0V44" stroke="#0F172A" strokeWidth="1.3" fill="none"/>
    </svg>
  );
}

export function QosulWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <span className="rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        <QosulLogo size={34} />
      </span>
      <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">Qoşul</span>
      <span className="hidden rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-600 sm:inline-block">
        Biznes
      </span>
    </span>
  );
}

/** Maskotlar — YALNIZ Hero, boş vəziyyətlər, təsdiq səhifələri üçün (Bölmə 2.1) */
export function QosulMascots({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-end justify-center ${className}`}>
      <QosulLogo size={96} />
    </div>
  );
}
