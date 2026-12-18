import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { PartnersBrowser } from "@/components/public/PartnersBrowser";
import { PartnersEmpty, type PartnerProfileData } from "@/components/public/Partners";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Partnyorlar",
  description:
    "Qoşul platformasında fəaliyyət göstərən məkanlar və tur şirkətlərinin ümumi profilləri — qeydiyyat məlumatları və şəkillər əsasında.",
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
          priceTier: true, capacity: true, areaSqm: true, openTime: true, closeTime: true,
          amenitiesJson: true, photosJson: true, fleetDescription: true,
        },
      },
      venues: { where: { isPublished: true }, select: { id: true, photosJson: true, amenitiesJson: true } },
      tours: { where: { status: "PUBLISHED", endDatetime: { gte: new Date() } }, select: { id: true } },
    },
  });

  return rows.map((p) => {
    const fallbackVenue = p.venues[0];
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
      priceTier: p.application?.priceTier ?? null,
      capacity: p.application?.capacity ?? null,
      areaSqm: p.application?.areaSqm ?? null,
      openTime: p.application?.openTime ?? null,
      closeTime: p.application?.closeTime ?? null,
      amenities: parseJsonArray(p.application?.amenitiesJson ?? fallbackVenue?.amenitiesJson),
      photos: parseJsonArray(p.application?.photosJson ?? fallbackVenue?.photosJson),
      fleetDescription: p.application?.fleetDescription ?? null,
      stats: { activeTours: p.tours.length, venues: p.venues.length },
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
    <PublicShell>
      {/* Səhifə başlığı */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Vitrin</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Partnyorların ümumi profilləri
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-500">
              Qoşulda təsdiqlənmiş hər biznes — qeydiyyat zamanı topladığımız məlumatlar və şəkillər
              əsasında ümumi profil: kateqoriya, ünvan, tutum, iş saatları, rahatlıqlar və şəkil qalereyası.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <span className="glass rounded-full px-4 py-1.5 text-sm font-semibold text-slate-700">
              {partners.length} partnyor
            </span>
            <span className="glass rounded-full px-4 py-1.5 text-sm font-semibold text-green-700">
              Təsdiqlənmiş və aktiv
            </span>
          </div>
        </Reveal>
      </section>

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
