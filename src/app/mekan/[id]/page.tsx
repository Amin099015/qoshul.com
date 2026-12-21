// Məkanın tam ictimai profil səhifəsi — /mekan/[id]
// Qeydiyyat və paneldən gələn real məlumatlar + Rust media servisi (qalereya, Reels,
// masa/kabinet depozitləri). «Profilə tam bax» kartları bura gətirir.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public/PublicShell";
import { VenueProfileClient } from "@/components/public/VenueProfileClient";
import type { GalleryPhoto, ReelItem } from "@/components/public/ProfileMedia";

export const dynamic = "force-dynamic";

const MEDIA_ORIGIN = process.env.MEDIA_PROXY_ORIGIN ?? "http://127.0.0.1:4000";

interface MediaPayload {
  profile?: { photoUrl: string | null; bio: string };
  gallery?: { id: string; src: string; caption: string }[];
  reels?: ReelItem[];
  spaces?: { id: string; kind: string; label: string; zone: string; row: number; col: number; seats: number; status: string; depositEnabled: boolean; depositAmount: number; depositNote: string }[];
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

async function getVenue(id: string) {
  const { prisma } = await import("@/lib/prisma");
  const venue = await prisma.venue.findUnique({
    where: { id },
    include: {
      partner: { select: { id: true, name: true, logoUrl: true, verifiedBadge: true, application: { select: { phone: true } } } },
      events: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!venue || !venue.isPublished) return null;

  // Rust media servisi — admin panelin «Profil və Media» paylaşımları + masa/kabinetlər
  // (type=VENUE: plan boşdursa nümunə masa/kabinet planı avtomatik yaranır — demo tam işlək)
  let media: MediaPayload = {};
  try {
    const res = await fetch(`${MEDIA_ORIGIN}/api/media/public/profile?partnerId=${encodeURIComponent(venue.partnerId)}&type=VENUE`, { cache: "no-store" });
    if (res.ok) media = (await res.json()) as MediaPayload;
  } catch { /* media servisi əlçatmazdıqda qeydiyyat şəkilləri ilə davam */ }

  // Qalereya: Rust store + qeydiyyat şəkilləri (birinci şəkil kover kimi istifadə olunur)
  const appPhotos = parseJsonArray(venue.photosJson);
  const gallery: GalleryPhoto[] = [
    ...appPhotos.map((src, i) => ({ id: `app-${i}`, src, caption: "" })),
    ...(media.gallery ?? []).map((g) => ({ id: g.id, src: g.src, caption: g.caption })),
  ];
  const deduped = gallery.filter((g, i, arr) => arr.findIndex((x) => x.src === g.src) === i);

  return {
    venue: {
      id: venue.id,
      name: venue.name,
      city: venue.city,
      address: venue.address,
      category: venue.category,
      subcategory: venue.subcategory,
      locationType: venue.locationType,
      tableCount: venue.tableCount,
      capacity: venue.capacity,
      areaSqm: venue.areaSqm,
      openTime: venue.openTime.slice(0, 5),
      closeTime: venue.closeTime.slice(0, 5),
      lat: venue.lat,
      lng: venue.lng,
      availableSeats: venue.currentAvailableSeats,
    },
    partner: {
      id: venue.partner.id,
      name: venue.partner.name,
      logoUrl: venue.partner.logoUrl,
      verified: venue.partner.verifiedBadge,
    },
    phone: venue.partner.application?.phone ?? null,
    photos: deduped,
    reels: media.reels ?? [],
    events: venue.events.map((e) => ({ id: e.id, title: e.title, description: e.description, kind: e.kind, startAt: e.startAt?.toISOString() ?? null })),
    spaces: media.spaces ?? [],
    amenities: parseJsonArray(venue.amenitiesJson),
    bio: media.profile?.bio ?? "",
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await getVenue(id);
    if (data) {
      return {
        title: `${data.venue.name} — Qoshul partnyor profili`,
        description: `${data.venue.name} (${data.venue.category}, ${data.venue.city}) — tutum ${data.venue.capacity} nəfər, ${data.photos.length} şəkil, Reels və canlı elanlar. Rezervasiya Qoshul tətbiqi ilə.`,
      };
    }
  } catch { /* notFound aşağıda */ }
  return { title: "Məkan tapılmadı — Qoshul" };
}

export default async function VenuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let data: Awaited<ReturnType<typeof getVenue>> = null;
  try {
    data = await getVenue(id);
  } catch (err) {
    console.error("[qosul] Məkan profili DB xətası:", err);
  }
  if (!data) notFound();

  return (
    <PublicShell>
      <VenueProfileClient {...data} />
    </PublicShell>
  );
}
