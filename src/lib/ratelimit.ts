// Rate Limiting — Bölmə 6.2: 5 ardıcıl səhv cəhd → 15 dəqiqəlik blok
import { prisma } from "./prisma";

const WINDOW_MS = 15 * 60 * 1000; // 15 dəqiqə
const MAX_FAILURES = 5;

export async function recordAttempt(opts: {
  email: string;
  ip: string;
  attempt: "CODE" | "LOGIN";
  success: boolean;
}) {
  await prisma.loginActivity.create({
    data: { email: opts.email.toLowerCase(), ip: opts.ip, attempt: opts.attempt, success: opts.success },
  });
}

/**
 * E-poçt və ya IP üzrə son 15 dəqiqədə 5+ səhv cəhd varsa blok statusu qaytarır.
 */
export async function checkRateLimit(opts: { email: string; ip: string; attempt: "CODE" | "LOGIN" }) {
  const since = new Date(Date.now() - WINDOW_MS);
  const email = opts.email.toLowerCase();

  // E-poçt üzrə ardıcıl səhv cəhdlər (müvəffəqiyyət ardıcıllığı pozur)
  const rows = await prisma.loginActivity.findMany({
    where: { email, attempt: opts.attempt, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    take: MAX_FAILURES,
  });

  const recentFailures = rows.filter((r) => !r.success).length;
  const blocked = recentFailures >= MAX_FAILURES;
  const retryAfterMs = blocked && rows.length > 0
    ? Math.max(0, WINDOW_MS - (Date.now() - rows[rows.length - 1].createdAt.getTime()))
    : 0;

  return { blocked, retryAfterMs, remaining: Math.max(0, MAX_FAILURES - recentFailures) };
}
