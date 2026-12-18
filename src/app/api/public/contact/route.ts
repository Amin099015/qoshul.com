// POST /api/public/contact — /elaqe səhifəsinin əlaqə forması.
// Müraciət ContactMessage cədvəlinə yazılır; sadə in-memory rate-limit (IP üzrə).
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Ad, soyad ən azı 2 simvol olmalıdır.").max(120),
  email: z.string().trim().email("Düzgün e-poçt ünvanı daxil edin.").max(160),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10, "Mesaj ən azı 10 simvol olmalıdır.").max(2000),
});

// IP üzrə sadə rate-limit: 10 dəqiqədə maksimum 5 müraciət
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > MAX_PER_WINDOW;
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Çox sayda müraciət göndərildi — 10 dəqiqədən sonra yenidən cəhd edin." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Yanlış sorğu formatı." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Məlumatlar tam deyil.";
    return NextResponse.json({ error: first }, { status: 400 });
  }

  try {
    const saved = await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        company: parsed.data.company || null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
    });
    return NextResponse.json({ ok: true, id: saved.id });
  } catch (err) {
    console.error("[qosul] contact xətası:", err);
    return NextResponse.json(
      { error: "Müraciət qeydə alınmadı — info@qosul.app ünvanına yaza bilərsiniz." },
      { status: 500 }
    );
  }
}
