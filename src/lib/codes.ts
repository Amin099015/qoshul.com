// QSL-XXXX-XX təsdiq kodları və müraciət nömrələri
// Kodlar bazada açıq mətn kimi yox, SHA-256 hash şəklində saxlanılır (Bölmə 6.2)
import { createHash, randomInt, randomUUID } from "crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // qarışıqlıq yaradan I, O, 0, 1 xaric

function randomChars(n: number) {
  let s = "";
  for (let i = 0; i < n; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

/** Yeni QSL-XXXX-XX təsdiq kodu yaradır (kriptoqrafik təsadüfülük ilə) */
export function generateApprovalCode(): string {
  return `QSL-${randomChars(4)}-${randomChars(2)}`;
}

/** Kodun SHA-256 hash-i (bazada yalnız bu saxlanılır) */
export function hashCode(code: string): string {
  return createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

/** Müraciət nömrəsi: APP-2026-0412 formatında, ildən asılı */
export function generateAppNumber(seq: number, year = new Date().getFullYear()): string {
  return `APP-${year}-${String(seq).padStart(4, "0")}`;
}

/** QR token (rezervasiya bileti) — 32 simvollik təsadüfi */
export function generateQrToken(): string {
  return randomUUID().replace(/-/g, "");
}

/** Kodu normal formatınə salır: istənilən qeyd → QSL-XXXX-XX */
export function normalizeCode(input: string): string {
  const clean = input.trim().toUpperCase().replace(/\s+/g, "");
  const m = clean.match(/^QSL-([A-Z0-9]{4})-([A-Z0-9]{2})$/);
  if (m) return clean;
  // QSL-AB12-CD yazılmayıbsa (məs. "ab12cd"), yenidən qurmağa çalış
  const raw = clean.replace(/^QSL-?/, "");
  if (raw.length === 6) return `QSL-${raw.slice(0, 4)}-${raw.slice(4)}`;
  return clean;
}
