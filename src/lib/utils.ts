// Format köməkçiləri — Azərbaycan dilində tarix/valyuta/status formaları
const AZ_MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr",
];

export function fmtAzn(v: number): string {
  return `${v.toFixed(2).replace(/\.00$/, "")} ₼`;
}

export function fmtDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getDate()} ${AZ_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function fmtTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function fmtDateTime(d: Date | string): string {
  return `${fmtDate(d)}, ${fmtTime(d)}`;
}

export function fmtTimeAgo(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "indi";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} dəq əvvəl`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} saat əvvəl`;
  return `${Math.floor(diffSec / 86400)} gün əvvəl`;
}

export function daysUntil(d: Date | string): number {
  const date = typeof d === "string" ? new Date(d) : d;
  return Math.ceil((date.getTime() - Date.now()) / 86400000);
}

export function priceTierLabel(tier: number): string {
  return tier === 1 ? "₼" : tier === 2 ? "₼₼" : "₼₼₼";
}

export function isValidPhone(p: string): boolean {
  return /^\+994\s?(50|51|55|70|77|99)\s?\d{3}\s?\d{2}\s?\d{2}$/.test(p.trim());
}

export function isValidEmail(e: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
}

/** Normal 24 saatlıq HH:MM yoxlaması */
export function isValidTime(t: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}
