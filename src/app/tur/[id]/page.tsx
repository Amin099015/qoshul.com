// Turun və ya tur şirkətinin tam ictimai profil səhifəsi — /tur/[id]
// id bir Tour id-dirsə → turun tam profili; Tour id deyil, TOUR tipli Partner id-dirsə
// → tur şirkətinin şirkət profili (aktiv turların siyahısı ilə).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public/PublicShell";
import { TourProfileClient } from "@/components/public/TourProfileClient";
import type { GalleryPhoto, ReelItem } from "@/components/public/ProfileMedia";

export const dynamic = "force-dynamic";

const MEDIA_ORIGIN = process.env.MEDIA_PROXY_ORIGIN ?? "http://127.0.0.1:4000";

interface MediaPayload {
  profile?: { photoUrl: string | null; bio: string };
  gallery?: { id: string; src: string; caption: string }[];
  reels?: ReelItem[];
  deposit?: { enabled: boolean; amount: number; per: string; note: string } | null;
}

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

async function fetchMedia(partnerId: string): Promise<MediaPayload> {
  try {
    const res = await fetch(`${MEDIA_ORIGIN}/api/media/public/profile?partnerId=${encodeURIComponent(partnerId)}`, { cache: "no-store" });
    if (res.ok) return (await res.json()) as MediaPayload;
  } catch { /* media servisi əlçatmazdıqda boş davam */ }
  return {};
}

async function getData(id: string) {
  const { prisma } = await import("@/lib/prisma");
  const now = new Date();

  // 1) Konkret tur?
  const tour = await prisma.tour.findUnique({
    where: { id },
    include: {
      partner: {
        select: {
          id: true, name: true, logoUrl: true, verifiedBadge: true, status: true,
          application: { select: { category: true, subcategory: true, addressText: true, lat: true, lng: true, phone: true, photosJson: true, fleetDescription: true } },
        },
      },
      busLayout: { select: { totalSeats: true } },
      seats: { select: { status: true } },
    },
  });

  if (tour && tour.status === "PUBLISHED") {
    const media = await fetchMedia(tour.partnerId);
    const app = tour.partner.application;
    const appPhotos = parseJsonArray(app?.photosJson);
    const gallery: GalleryPhoto[] = [
      ...(tour.coverUrl ? [{ id: "cover", src: tour.coverUrl, caption: "" }] : []),
      ...appPhotos.map((src, i) => ({ id: `app-${i}`, src, caption: "" })),
      ...(media.gallery ?? []).map((g) => ({ id: g.id, src: g.src, caption: g.caption })),
    ];
    const deduped = gallery.filter((g, i, arr) => arr.findIndex((x) => x.src === g.src) === i);
    const totalSeats = tour.seats.length || (tour.busLayout?.totalSeats ?? 0);

    return {
      mode: "tour" as const,
      tour: {
        id: tour.id,
        title: tour.title,
        description: tour.description,
        category: tour.category,
        city: tour.city,
        priceAzn: tour.priceAzn,
        startDatetime: tour.startDatetime.toISOString(),
        startAddress: tour.startAddress,
        destination: tour.destination,
        lat: tour.startLat,
        lng: tour.startLng,
        availableSeats: tour.seats.filter((s) => s.status === "AVAILABLE").length,
        totalSeats,
        timeline: (() => { try { return JSON.parse(tour.timelineJson ?? "[]") ?? []; } catch { return []; } })(),
      },
      company: null,
      tours: [],
      photos: deduped,
      reels: media.reels ?? [],
      deposit: media.deposit ?? null,
      bio: media.profile?.bio ?? "",
      metaName: tour.title,
    };
  }

  // 2) Tur şirkətinin profili (id = partner id)?
  const partner = await prisma.partner.findUnique({
    where: { id },
    include: {
      application: { select: { category: true, subcategory: true, addressText: true, lat: true, lng: true, phone: true, photosJson: true, fleetDescription: true } },
      tours: {
        where: { status: "PUBLISHED", endDatetime: { gte: now } },
        orderBy: { startDatetime: "asc" },
        include: { busLayout: { select: { totalSeats: true } }, seats: { select: { status: true } } },
      },
    },
  });
  if (partner && partner.type === "TOUR" && partner.status === "ACTIVE") {
    const media = await fetchMedia(partner.id);
    const app = partner.application;
    const appPhotos = parseJsonArray(app?.photosJson);
    const gallery: GalleryPhoto[] = [
      ...appPhotos.map((src, i) => ({ id: `app-${i}`, src, caption: "" })),
      ...(media.gallery ?? []).map((g) => ({ id: g.id, src: g.src, caption: g.caption })),
    ];
    const deduped = gallery.filter((g, i, arr) => arr.findIndex((x) => x.src === g.src) === i);

    const tours = partner.tours.map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      city: t.city,
      priceAzn: t.priceAzn,
      startDatetime: t.startDatetime.toISOString(),
      availableSeats: t.seats.filter((s) => s.status === "AVAILABLE").length,
      totalSeats: t.seats.length || (t.busLayout?.totalSeats ?? 0),
      destination: t.destination,
    }));
    const availableSeats = tours.reduce((acc, t) => acc + t.availableSeats, 0);

    return {
      mode: "company" as const,
      tour: null,
      company: {
        id: partner.id,
        name: partner.name,
        logoUrl: partner.logoUrl,
        verified: partner.verifiedBadge,
        category: app?.category ?? null,
        address: app?.addressText ?? null,
        lat: app?.lat ?? null,
        lng: app?.lng ?? null,
        fleetDescription: app?.fleetDescription ?? null,
        phone: app?.phone ?? null,
        activeTours: tours.length,
        availableSeats,
      },
      tours,
      photos: deduped,
      reels: media.reels ?? [],
      deposit: media.deposit ?? null,
      bio: media.profile?.bio ?? "",
      metaName: partner.name,
    };
  }

  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await getData(id);
    if (data) {
      return {
        title: `${data.metaName} — Qoshul partnyor profili`,
        description: `${data.metaName} — ${data.mode === "tour" ? "aktiv tur, marşrut və boş yerlər" : "tur şirkəti profili, aktiv turlar və boş yerlər"}. Rezervasiya Qoshul tətbiqi ilə.`,
      };
    }
  } catch { /* notFound aşağıda */ }
  return { title: "Tapılmadı — Qoshul" };
}

export default async function TourPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let data: Awaited<ReturnType<typeof getData>> = null;
  try {
    data = await getData(id);
  } catch (err) {
    console.error("[qosul] Tur profili DB xətası:", err);
  }
  if (!data) notFound();
  const { metaName: _metaName, ...props } = data;

  return (
    <PublicShell>
      <TourProfileClient {...props} />
    </PublicShell>
  );
}
