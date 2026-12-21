import Link from "next/link";
import { BadgeCheck, Bus, PieChart, Plus, Sparkles, UserCheck, type LucideIcon } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { PhotoBackdrop } from "@/components/public/PhotoBackdrop";
import { PricingSection } from "@/components/public/PricingSection";
import { PartnerProfileCard, PartnersEmpty, type PartnerProfileData } from "@/components/public/Partners";

export const dynamic = "force-dynamic";

// Ana səhifə — yalnız qeydiyyatdan toplanan REAL məlumatlar (komanda/işçi yoxdur),
// foto-fonlu Liquid Glass bölmələr, canlı statistika, qiymətlər və AI xidmətləri.
function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

async function getData() {
  const [{ prisma }, { sweepExpiredHolds }] = await Promise.all([import("@/lib/prisma"), import("@/lib/seats")]);
  await sweepExpiredHolds();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [partnerRows, monthReservations, activeTours, publishedTours] = await Promise.all([
    prisma.partner.findMany({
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
          where: { status: "PUBLISHED", endDatetime: { gte: now } },
          select: { id: true, seats: { select: { status: true } } },
        },
      },
    }),
    prisma.reservation.count({ where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } } }),
    prisma.tour.count({ where: { status: "PUBLISHED", endDatetime: { gte: now } } }),
    prisma.tour.findMany({ where: { status: "PUBLISHED" }, select: { seats: { select: { status: true } } } }),
  ]);

  let totalSeats = 0, taken = 0;
  for (const t of publishedTours) for (const s of t.seats) { totalSeats++; if (s.status === "BOOKED") taken++; }
  const occupancy = totalSeats > 0 ? Math.round((taken / totalSeats) * 100) : 0;

  const partners: PartnerProfileData[] = partnerRows.map((p) => {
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
      // Tam profil keçidi: məkan → /mekan/:id (ilk dərc olunmuş məkan), tur şirkəti → /tur/:id
      profileHref: p.type === "VENUE" ? (fallbackVenue ? `/mekan/${fallbackVenue.id}` : null) : `/tur/${p.id}`,
      stats: { activeTours: p.tours.length, availableSeats, venues: p.venues.length },
    };
  });

  return { partners, stats: { partners: partners.length, monthReservations, activeTours, occupancy } };
}

export default async function HomePage() {
  let payload: Awaited<ReturnType<typeof getData>> | null = null;
  try {
    payload = await getData();
  } catch (err) {
    console.error("[qosul] Ana səhifə DB xətası:", err);
  }
  const partners = payload?.partners ?? [];
  const stats = payload?.stats ?? { partners: 0, monthReservations: 0, activeTours: 0, occupancy: 0 };

  const kpis: { icon: LucideIcon; tone: "green" | "orange"; label: string; value: string | number; hint: string }[] = [
    { icon: BadgeCheck, tone: "green", label: "Təsdiqlənmiş partnyor", value: stats.partners, hint: "Qoshulda fəaliyyət göstərən məkan və tur şirkəti" },
    { icon: Bus, tone: "orange", label: "Canlı turlar", value: stats.activeTours, hint: "Bu an satışda olan aktiv turlar" },
    { icon: UserCheck, tone: "green", label: "Aylıq qoşulma", value: stats.monthReservations, hint: "Mobil tətbiq üzərindən edilən rezervasiyalar" },
    { icon: PieChart, tone: "orange", label: "Məşğulluq", value: `${stats.occupancy}%`, hint: "Dərc olunan turların oturacaq doluluğu" },
  ];

  const steps = [
    { n: "01", title: "Müraciət et", text: "Məkan və ya tur şirkəti formasını 5 dəqiqədə doldurun — müraciətiniz «Təsdiq gözləyir» statusuna düşür." },
    { n: "02", title: "Qoshul komandası yoxlayır", text: "Daxili yoxlama tamamlanandan sonra təsdiq kodu (QSL-XXXX-XX) e-poçtla göndərilir — 72 saat keçərlidir." },
    { n: "03", title: "Kodla ilk giriş", text: "Kod və e-poçtla birinci girişdə daimi şifrənizi yaradırsınız — kod təkistifadəlik olur." },
    { n: "04", title: "Panelə qoşul", text: "Turlar, avtobus oturacaqları, masalar və rezervasiyalar — hamısı bir paneldə, tətbiqlə real vaxt sinxron." },
  ];

  const aiCards = [
    {
      title: "AI Analiz",
      text: "Rezervasiyalar, doluluq saatları və təkrarlanan axınlar avtomatik təhlil olunur — «ən qəbul saatım nə vaxtdır?» sualına dəqiq cavab.",
      tag: "Pro funksiyası",
    },
    {
      title: "AI Tövsiyələr",
      text: "Platforma məkanınızın doluluq nəticələrinə baxaraq kampaniya saatı, elan mətni və öndərmə təklifləri formalaşdırır.",
      tag: "Pro funksiyası",
    },
    {
      title: "Digər AI xidmətləri",
      text: "Pro abunəliyində yeni açılan AI alətləri — təsvir yazma köməkçisi, şəkil seçimi və tədbir ideyaları birbaşa panelinizdə.",
      tag: "Pro funksiyası",
    },
  ];

  const faqs = [
    { q: "Vebsaytdan bilet ala bilərəmmi?", a: "Xeyr — Qoshul veb platforması tam B2B-dir. Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir. Vitrindəki «Qoshul tətbiqində aç» düyməsi sizi birbaşa tətbiqə yönləndirir (QR və ya deep link ilə)." },
    { q: "Partnyor profili nədən ibarətdir?", a: "Qeydiyyat formasında topladığımız məlumatlar — kateqoriya, ünvan, xəritə konumu, tutum, iş saatları, orta hesab, rahatlıqlar və yüklədiyiniz şəkillər — partnyorun ümumi profilini yaradır. Bu profil «Partnyorlar» səhifəsində ictimai vitrində yayımlanır." },
    { q: "Partnyor olmaq üçün nə lazımdır?", a: "Məkan (restoran, kafe, lounge) və ya tur şirkəti formalarından birini doldurun. Qoshul komandası müraciəti yoxlayır, təsdiqləndikdə e-poçtla təsdiq kodu (QSL-XXXX-XX) göndərilir. Kodla ilk girişdə şifrənizi yaradırsınız." },
    { q: "AI xidmətləri necə açılır?", a: "AI analiz və digər AI xidmətləri Pro abunəliyində açılır. Standart və Plus istifadəçiləri paketi yüksəltdikdə AI analiz dərhal panelində aktivləşir." },
    { q: "Veb panel mobil tətbiqlə necə sinxronlaşır?", a: "Hər ikisi eyni mərkəzli verilənlər bazasına qoşulub. Vebdə oturacağı bağlayan kimi 1 saniyədən az müddətdə tətbiqdə həmin oturacaq «Dolu» görünür — ayrıca sinxronizasiya yoxdur, tək baza var." },
    { q: "Yönləndirilən müştəri üzrə qəpik necə işləyir?", a: "Abunə paketinə əlavə olaraq, Qoshul tətbiqi vasitəsilə sizə yönləndirilən hər real müştəri üçün paketinizə uyğun qəpik ödənişi tətbiq olunur — detallar «Qiymətlər» bölməsindədir." },
  ];

  return (
    <PublicShell bleed>
      {/* ============ HERO — Azərbaycan təbiəti foto fonu + Liquid Glass ============ */}
      <PhotoBackdrop src="/bg/hero-evening.jpg" alt="" overlay="medium" speed={0.07}>
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-8 lg:pt-36">
          <div className="mx-auto max-w-3xl text-center">
            <div>
              <span className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white ring-1 ring-white/40">
                <span className="pulse-dot h-2 w-2 rounded-full bg-green-400" />
                Canlı B2B idarəetmə mərkəzi
              </span>
              <h1 className="mt-6 font-display text-[2.75rem] font-extrabold leading-[1.06] tracking-tight text-white drop-shadow-lg sm:text-6xl">
                Biznesini idarə et,<br />
                <span className="bg-gradient-to-r from-green-300 via-emerald-200 to-orange-300 bg-clip-text text-transparent">
                  boş yerlərini canlı doldur
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">
                Məkanlar və tur şirkətləri üçün vahid platforma. Partnyor profiliniz —
                qeydiyyatdakı məlumatlar və şəkilləriniz — ictimai vitrində görünür,
                minlərlə istifadəçi isə Qoshul tətbiqindən birbaşa sizə qoşulur.
              </p>
              <div className="mt-9 flex flex-wrap gap-4">
                <Link href="/qeydiyyat" className="btn-liquid sheen relative rounded-full px-8 py-4 text-base font-semibold text-white">
                  Partnyor kimi müraciət et →
                </Link>
                <Link href="/partnyorlar" className="glass-dark glass-dark-hover rounded-full px-8 py-4 text-base font-semibold text-white">
                  Partnyorları gör
                </Link>
              </div>
              <p className="mt-6 text-xs text-white/50">
                Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir.
              </p>
            </div>
          </div>
        </div>
      </PhotoBackdrop>

      {/* Təsdiqlənmiş partnyor / Canlı turlar — Hero şəklindən tam aşağıda, ayrı və
          təmiz statistika bölməsi. Heç bir mənfi margin/overlap yoxdur. */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {kpis.map((k, i) => (
                <div
                  key={k.label}
                  className={`glass group rounded-[1.75rem] px-5 py-6 text-center shadow-xl ring-1 ring-white/80 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl ${
                    i % 2 === 0 ? "" : ""
                  }`}
                >
                  <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${k.tone === "orange" ? "bg-orange-500/12 text-orange-600 ring-1 ring-orange-500/20" : "bg-green-500/12 text-green-700 ring-1 ring-green-500/20"}`}>
                    <k.icon size={22} aria-hidden />
                  </span>
                  <div className="mt-3.5 font-display text-3xl font-extrabold tracking-tight text-slate-900">{k.value}</div>
                  <div className="mt-1 text-xs font-bold text-slate-600">{k.label}</div>
                  <div className="mt-0.5 hidden text-[11px] leading-snug text-slate-400 sm:block">{k.hint}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ PARTNYORLAR — yalnız qeydiyyat məlumatları ============ */}
      <section id="partnyorlar" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Hazırkı partnyorlarımız</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  Partnyorların ümumi profilləri
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-500">
                  Yalnız qeydiyyatdan toplanan real məlumatlar: kateqoriya, ünvan, xəritə konumu,
                  tutum, masa sayı, sahə, iş saatları, seçilmiş xüsusiyyətlər və şəkil qalereyası.
                </p>
              </div>
              <Link href="/partnyorlar" className="btn-glass rounded-full px-5 py-2.5 text-sm font-semibold text-slate-700">
                Bütün partnyorlar →
              </Link>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {partners.slice(0, 4).map((p, i) => (
              <Reveal key={p.id} delay={i * 90}>
                <PartnerProfileCard partner={p} />
              </Reveal>
            ))}
          </div>

          {partners.length === 0 && (
            <Reveal className="mt-10">
              <PartnersEmpty />
            </Reveal>
          )}
        </div>
      </section>

      {/* ============ NECƏ İŞLƏYİR — səyahət foto fonu + tünd şüşə ============ */}
      <PhotoBackdrop src="/bg/steps-bus.jpg" alt="" overlay="deep" speed={0.06} id="nece-isleyir" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-300">Qoshulma axını</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-md sm:text-4xl">Necə işləyir?</h2>
              <p className="mt-3 text-white/75">
                Müraciət → Daxili yoxlama → Təsdiq kodu (e-poçtla) → Admin panel. Heç bir şirkət formasını göndərən kimi avtomatik panelləşmir.
              </p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 90}>
                <div className="glass-dark glass-dark-hover sheen relative h-full overflow-hidden rounded-[1.75rem] p-6">
                  <span className="font-display text-5xl font-extrabold tracking-tight text-white/30">{s.n}</span>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </PhotoBackdrop>

      {/* ============ QİYMƏTLƏR — segmented toggle (açıq fon, oxunaqlılıq) ============ */}
      <section id="qiymetler" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Abunəlik</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Qiymətlər</h2>
              <p className="mt-3 text-slate-500">
                Məkanlar və tur şirkətləri üçün şəffaf paketlər — aylıq abonə + yönləndirilən müştəri başına qəpik.
              </p>
            </div>
          </Reveal>
          <Reveal className="mt-10" delay={80}>
            <PricingSection />
          </Reveal>
        </div>
      </section>

      {/* ============ AI XİDMƏTLƏRİ — axşam foto fonu + tünd şüşə ============ */}
      <PhotoBackdrop src="/bg/evening.jpg" alt="" overlay="soft" speed={0.06} id="ai" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-300">Pro funksiyası</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-md sm:text-4xl">
                Pro abunəliyində <span className="bg-gradient-to-r from-orange-300 to-amber-300 bg-clip-text text-transparent">AI</span> açılır
              </h2>
              <p className="mt-3 text-white/75">
                AI analiz və digər AI xidmətləri Pro paketə keçdikdə dərhal aktivləşir — eyni panel, eyni məlumat, daha ağıllı qərarlar.
              </p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {aiCards.map((a, i) => (
              <Reveal key={a.title} delay={i * 90}>
                <div className="glass-dark glass-dark-hover sheen relative h-full overflow-hidden rounded-[1.75rem] p-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-400/15 px-3 py-1 text-[11px] font-bold text-orange-300 ring-1 ring-orange-300/30">
                    <Sparkles size={11} className="text-orange-300" aria-hidden />
                    {a.tag}
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold text-white">{a.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/75">{a.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </PhotoBackdrop>

      {/* ============ FAQ ============ */}
      <section id="faq" className="scroll-mt-24">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-center text-xs font-bold uppercase tracking-[0.22em] text-green-700">Suallar</p>
            <h2 className="mt-3 text-center font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Tez-tez verilən suallar</h2>
          </Reveal>
          <div className="mt-10 space-y-3">
            {faqs.map((f, i) => (
              <Reveal key={i} delay={i * 60}>
                <details className="glass group rounded-[1.5rem] p-5 transition-all duration-500 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-bold text-slate-900">
                    {f.q}
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-700 transition-transform duration-300 group-open:rotate-45">
                      <Plus size={13} aria-hidden />
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-8 text-center text-sm text-slate-500">
              Daha çox sual var? Hamısı{" "}
              <Link href="/faq" className="font-semibold text-green-700 underline underline-offset-2">FAQ səhifəsində</Link>{" "}
              — kodla giriş, qəpik hesablaması, oturacaq xəritəsi, QR check-in və paket dəyişikliyi. Paket detalları{" "}
              <Link href="/qiymetler" className="font-semibold text-green-700 underline underline-offset-2">Qiymətlər</Link> səhifəsindədir.
            </p>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
