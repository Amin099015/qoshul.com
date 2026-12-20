// Qoshul rəsmi loqosu — brendin təqdim etdiyi orijinal loqo faylı (public/logo.png).
// QAYDA: burada heç bir süni SVG/ikon/emoji ÇƏKİLMİR — yalnız <img> ilə orijinal
// loqo, nisbəti qorunaraq (610×475), kəsilmədən istifadə olunur.
const LOGO_SRC = "/logo.png";
const LOGO_SRC_SMALL = "/logo-180.png"; // kiçik ölçülər üçün öncədən kəskinləşdirilmiş variant
const LOGO_W = 610;
const LOGO_H = 475;

/** Orijinal loqo şəkli — nisbət qorunur, hündürlük üzərindən ölçülür. */
export function QosulLogo({ size = 40, className = "" }: { size?: number; className?: string }) {
  const w = Math.round((size * LOGO_W) / LOGO_H);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={size <= 52 ? LOGO_SRC_SMALL : LOGO_SRC}
      alt="Qoshul loqosu"
      width={w}
      height={size}
      style={{ height: `${size}px`, width: `${w}px` }}
      className={`block select-none ${className}`}
      draggable={false}
    />
  );
}

/** Navbar / Footer wordmark: loqo + yalnız "Qoshul" adı. */
export function QosulWordmark({ size = 38, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="rounded-2xl bg-white/80 p-1 shadow-sm ring-1 ring-black/5">
        <QosulLogo size={size} />
      </span>
      <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">Qoshul</span>
    </span>
  );
}

/** Loqo — giriş/aktivləşdirmə ekranları və boş vəziyyətlər üçün. */
export function QosulMascots({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`flex items-center justify-center ${className}`}>
      <QosulLogo size={size} />
    </span>
  );
}
