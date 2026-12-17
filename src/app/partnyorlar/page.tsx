import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PartnersBrowser } from "@/components/public/PartnersBrowser";
import type { PartnerShowcaseData } from "@/components/public/Partners";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Partnyorlar və Komandaları",
  description:
    "Qoşul platformasında fəaliyyət göstərən partnyorlar — tur şirkətləri və məkanlar — və onların komandalarının işçi profilləri: şəkillər, vəzifələr və təcrübələr.",
};

async function getPartners(): Promise<PartnerShowcaseData[]> {
  const { prisma } = await import("@/lib/prisma");
  const rows = await prisma.partner.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: {
      owner: { select: { fullName: true, phone: true } },
      application: { select: { category: true, subcategory: true, addressText: true } },
      staff: {
        where: { fullName: { not: null } },
        orderBy: [{ isActive: "desc" }, { role: "asc" }],
        select: { id: true, fullName: true, position: true, photoUrl: true, bio: true, role: true, isActive: true },
      },
      venues: { where: { isPublished: true }, select: { id: true } },
      tours: { where: { status: "PUBLISHED" }, select: { id: true } },
    },
  });

  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    type: p.type as "TOUR" | "VENUE",
    logoUrl: p.logoUrl,
    verified: p.verifiedBadge,
    since: p.createdAt.toISOString(),
    category: p.application?.category ?? (p.type === "TOUR" ? "Tur şirkəti" : "Məkan"),
    subcategory: p.application?.subcategory ?? null,
    address: p.application?.addressText ?? null,
    contactPerson: p.owner.fullName,
    phone: p.owner.phone,
    stats: { activeTours: p.tours.length, venues: p.venues.length, staff: p.staff.length },
    staff: p.staff.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      position: s.position,
      photoUrl: s.photoUrl,
      bio: s.bio,
      role: s.role,
      active: s.isActive,
    })),
  }));
}

export default async function PartnersPage() {
  let partners: PartnerShowcaseData[] = [];
  try {
    partners = await getPartners();
  } catch (err) {
    console.error("[qosul] Partnyorlar səhifəsi DB xətası:", err);
  }

  const staffTotal = partners.reduce((acc, p) => acc + p.staff.length, 0);

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* Səhifə başlığı */}
      <section className="relative overflow-hidden bg-emerald-950">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-green-500/20 blur-3xl" />
          <div className="absolute -right-20 top-0 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.13]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "44px 44px" }}
          />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-300">Vitrin</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Partnyorlar və komandaları
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-100/75">
            Qoşulda təsdiqlənmiş hər biznes və onun komandası. İşçi profilləri — şəkil, vəzifə və təcrübə —
            partnyorun öz panelindən idarə olunur və burada hər kəsə açıq görünür.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 font-semibold text-white backdrop-blur">
              {partners.length} partnyor
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 font-semibold text-white backdrop-blur">
              {staffTotal} işçi profili
            </span>
            <span className="rounded-full border border-green-400/30 bg-green-400/10 px-4 py-1.5 font-semibold text-green-300">
              Təsdiqlənmiş və aktiv
            </span>
          </div>
        </div>
      </section>

      {/* Brauzer: filtrlər + kartlar */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <PartnersBrowser partners={partners} />
      </section>

      <PublicFooter />
    </div>
  );
}
