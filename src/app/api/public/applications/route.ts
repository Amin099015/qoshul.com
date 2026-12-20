// POST /api/public/applications — Partnyor qeydiyyat formaları (Bölmə 5)
// Müraciət bazaya yazılır → "Təsdiq gözləyir" statusu + müraciət nömrəsi qaytarılır.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateAppNumber } from "@/lib/codes";
import { notifyTeamOfApplication } from "@/lib/email";
import { AMENITIES, VENUE_LOCATION_TYPES } from "@/lib/constants";

const photoSchema = z
  .array(z.string().startsWith("data:image/"))
  .max(6, "Maksimum 6 şəkil yükləyə bilərsiniz.");

const venueSchema = z.object({
  type: z.literal("VENUE"),
  businessName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(25),
  email: z.string().trim().email(),
  category: z.string().min(1),
  subcategory: z.string().optional().nullable(),
  locationType: z.enum(VENUE_LOCATION_TYPES.map((t) => t.value) as [string, ...string[]]),
  tableCount: z.number().int().min(1).max(2000),
  lat: z.number(),
  lng: z.number(),
  addressText: z.string().trim().min(3).max(200),
  capacity: z.number().int().min(1).max(10000),
  areaSqm: z.number().positive(),
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Açılış saatı HH:MM formatında olmalıdır"),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Bağlanma saatı HH:MM formatında olmalıdır"),
  amenities: z.array(z.enum(AMENITIES as unknown as [string, ...string[]])).max(40).default([]),
  photos: photoSchema.default([]),
});

const tourSchema = z.object({
  type: z.literal("TOUR"),
  businessName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(25),
  email: z.string().trim().email(),
  category: z.string().min(1),
  subcategory: z.string().optional().nullable(),
  lat: z.number(),
  lng: z.number(),
  addressText: z.string().trim().min(3).max(200),
  fleetDescription: z.string().trim().min(2).max(120),
  photos: photoSchema.default([]),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Yanlış sorğu formatı." }, { status: 400 });
  }

  const type = (body as { type?: string })?.type;
  const parsed = type === "TOUR" ? tourSchema.safeParse(body) : venueSchema.safeParse(body);

  if (!parsed.success) {
    const zIssues = parsed.error.issues;
    const issues = zIssues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    }));
    const az = zIssues.map((i) => `${azFieldLabel(String(i.path[0] ?? ""))}: ${azIssueLabel(i)}`).join(" • ");
    return NextResponse.json({ error: az || "Formu yoxlayın — bəzi sahələr düzgün deyil.", issues }, { status: 400 });
  }

  const data = parsed.data;

  // Unikal müraciət nömrəsi: APP-2026-0412
  const seq = (await prisma.partnerApplication.count()) + 1;
  let appNumber = generateAppNumber(seq);
  // Nadir toqquşma üçün
  while (await prisma.partnerApplication.findUnique({ where: { appNumber } })) {
    appNumber = generateAppNumber(seq + Math.floor(Math.random() * 9000));
  }

  const application = await prisma.partnerApplication.create({
    data: {
      appNumber,
      type: data.type,
      businessName: data.businessName,
      phone: data.phone,
      email: data.email.toLowerCase(),
      category: data.category,
      subcategory: data.subcategory ?? null,
      ...(data.type === "VENUE"
        ? {
            locationType: (data as z.infer<typeof venueSchema>).locationType,
            tableCount: (data as z.infer<typeof venueSchema>).tableCount,
            capacity: (data as z.infer<typeof venueSchema>).capacity,
            areaSqm: (data as z.infer<typeof venueSchema>).areaSqm,
            openTime: (data as z.infer<typeof venueSchema>).openTime,
            closeTime: (data as z.infer<typeof venueSchema>).closeTime,
            amenitiesJson: JSON.stringify((data as z.infer<typeof venueSchema>).amenities),
            photosJson: JSON.stringify(data.photos),
          }
        : {
            fleetDescription: (data as z.infer<typeof tourSchema>).fleetDescription,
            photosJson: JSON.stringify(data.photos),
          }),
      lat: data.lat,
      lng: data.lng,
      addressText: data.addressText,
      status: "PENDING",
    },
  });

  // Qoshul komandasına bildiriş (outbox)
  await notifyTeamOfApplication({
    appNumber,
    businessName: data.businessName,
    type: data.type,
  });

  return NextResponse.json(
    {
      ok: true,
      appNumber: application.appNumber,
      status: "PENDING",
      message: "Müraciətiniz göndərildi və «Təsdiq gözləyir» statusuna düşdü.",
    },
    { status: 201 }
  );
}

function azFieldLabel(f: string): string {
  const map: Record<string, string> = {
    businessName: "Şirkət/Məkan adı",
    phone: "Əlaqə telefonu",
    email: "E-poçt",
    category: "Kateqoriya",
    lat: "Xəritə pini",
    addressText: "Ünvan",
    capacity: "Ümumi tutum",
    areaSqm: "Sahəsi (m²)",
    openTime: "Açılış saatı",
    closeTime: "Bağlanma saatı",
    locationType: "Yerləşmə növü",
    tableCount: "Masa sayı",
    fleetDescription: "Parkın həcmi / nəqliyyat sayı",
    photos: "Şəkillər",
    amenities: "Xüsusiyyətlər",
  };
  return map[f.split(".")[0]] ?? f;
}

function azIssueLabel(i: { path: (string | number | symbol)[]; message: string; code: string }): string {
  if (i.code === "too_small") return "ən azı icazə verilən həddə olmalıdır";
  if (i.code === "too_big") return "maksimum həddi aşır";
  if (i.message.includes("email")) return "düzgün e-poçt formatında olmalıdır";
  return i.message;
}
