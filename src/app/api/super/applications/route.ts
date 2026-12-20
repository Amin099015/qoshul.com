// GET /api/super/applications — Müraciət növbəsi (Bölmə 8.1)
// Filtrlər: status (PENDING/APPROVED/REJECTED), type (VENUE/TOUR)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Yalnız Qoshul komandası üçün." }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");

  const apps = await prisma.partnerApplication.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { approvalCode: true },
  });

  return NextResponse.json(
    apps.map((a) => ({
      id: a.id,
      appNumber: a.appNumber,
      type: a.type,
      businessName: a.businessName,
      phone: a.phone,
      email: a.email,
      category: a.category,
      subcategory: a.subcategory,
      locationType: a.locationType,
      tableCount: a.tableCount,
      lat: a.lat,
      lng: a.lng,
      addressText: a.addressText,
      capacity: a.capacity,
      areaSqm: a.areaSqm,
      openTime: a.openTime,
      closeTime: a.closeTime,
      amenities: a.amenitiesJson ? JSON.parse(a.amenitiesJson) : [],
      fleetDescription: a.fleetDescription,
      photos: a.photosJson ? JSON.parse(a.photosJson) : [],
      status: a.status,
      rejectReason: a.rejectReason,
      createdAt: a.createdAt.toISOString(),
      codeExpiresAt: a.approvalCode?.expiresAt?.toISOString() ?? null,
      codeUsed: !!a.approvalCode?.usedAt,
    }))
  );
}
