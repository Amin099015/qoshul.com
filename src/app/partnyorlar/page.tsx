import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { PhotoBackdrop } from "@/components/public/PhotoBackdrop";
import { PartnersBrowser } from "@/components/public/PartnersBrowser";
import { PartnersEmpty, type PartnerProfileData } from "@/components/public/Partners";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Partnyorlar",
  description:
    "Qoshul platformasında fəaliyyət göstərən məkanlar və tur şirkətlərinin ümumi profilləri — yalnız qeydiyyat məlumatları və şəkillər əsasında.",
};

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

async function getPartners(): Promise<PartnerProfileData[]> {
  const { prisma } = await import("@/lib/prisma");
  const rows = await prisma.partner.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: {
      application: {
        select: {
          category: true, subcategory: true, addressText: true, phone: true,
          lat: true, lng: true,
          locationType: true, tableCount: true, capacity: true, areaSqm: true, openTime: true, closeTime: true,
          amenitiesJson: true, photosJson: true, fleetDescription: true,
        },
      },
      venues: {
        where: { isPublished: true },
        select: { id: true, photosJson: true, amenitiesJson: true, zones: { select: { totalTables: true } } },
      },
      tours: {
        where: { status: "PUBLISHED", endDatetime: { gte: new Date() } },
        select: { id: true, seats: { select: { status: true } } },
      },
    },
  });

  return rows.map((p) => {
    const fallbackVenue = p.venues[0];
    const tables = p.venues.reduce((acc, v) => acc + v.zones.reduce((a, z) => a + z.totalTables, 0), 0) || null;
    const availableSeats = p.tours.reduce(
      (acc, t) => acc + t.seats.filter((s) => s.status === "AVAILABLE").length,
      0
    );
    return {
      id: p.id,
      name: p.name,
      type: p.type as "TOUR" | "VENUE",
      logoUrl: p.logoUrl,
      verified: p.verifiedBadge,
      since: p.createdAt.toISOString(),
      category: p.application?.category ?? (p.type === "TOUR" ? "Tur şirkəti" : "Məkan"),
      subcategory: p.application?.subcategory ?? null,
      address: p.application?.addressText ?? null,
      phone: p.application?.phone ?? null,
      lat: p.application?.lat ?? null,
      lng: p.application?.lng ?? null,
      locationType: p.application?.locationType ?? null,
      tableCount: p.application?.tableCount ?? null,
      capacity: p.application?.capacity ?? null,
      tables,
      areaSqm: p.application?.areaSqm ?? null,
      openTime: p.application?.openTime ?? null,
      closeTime: p.application?.closeTime ?? null,
      amenities: parseJsonArray(p.application?.amenitiesJson ?? fallbackVenue?.amenitiesJson),
      photos: parseJsonArray(p.application?.photosJson ?? fallbackVenue?.photosJson),
      fleetDescription: p.application?.fleetDescription ?? null,
      // Tam profil keçidi: məkan → /mekan/:id, tur şirkəti → /tur/:id
      profileHref: p.type === "VENUE" ? (fallbackVenue ? `/mekan/${fallbackVenue.id}` : null) : `/tur/${p.id}`,
      stats: { activeTours: p.tours.length, availableSeats, venues: p.venues.length },
    };
  });
}

export default async function PartnersPage() {
  let partners: PartnerProfileData[] = [];
  try {
    partners = await getPartners();
  } catch (err) {
    console.error("[qosul] Partnyorlar səhifəsi DB xətası:", err);
  }

  return (
    <PublicShell bleed>
      {/* Səhifə başlığı — terras/axşam foto fonu üzərində şüşə */}
      <PhotoBackdrop src="/bg/terrace.jpg" alt="" overlay="medium" speed={0.06}>
        <div className="mx-auto max-w-7xl px-4 pt-28 pb-14 sm:pt-32 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-300 drop-shadow-sm">Vitrin</p>
              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white drop-shadow-md sm:text-5xl">
                Partnyorların ümumi profilləri
              </h1>
              <p className="mt-4 text-base leading-relaxed text-white/90 drop-shadow-sm">
                Yalnız qeydiyyatdan toplanan real məlumatlar — kateqoriya, ünvan, xəritə konumu,
                tutum, iş saatları, orta hesab, seçilmiş xüsusiyyətlər və şəkil qalereyası.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="glass-dark rounded-full px-4 py-1.5 text-sm font-semibold text-white">
                {partners.length} partnyor
              </span>
              <span className="glass-dark rounded-full px-4 py-1.5 text-sm font-semibold text-green-300">
                Təsdiqlənmiş və aktiv
              </span>
            </div>
          </Reveal>
        </div>
      </PhotoBackdrop>

      {/* Brauzer: filtrlər + axtarış + profil kartları */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {partners.length > 0 ? (
          <PartnersBrowser partners={partners} />
        ) : (
          <PartnersEmpty />
        )}
      </section>
    </PublicShell>
  );
}
