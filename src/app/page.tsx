import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { Parallax } from "@/components/public/Parallax";
import { PhotoBackdrop } from "@/components/public/PhotoBackdrop";
import { SeatMapPreview } from "@/components/public/SeatMapPreview";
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
            priceTier: true, capacity: true, areaSqm: true, openTime: true, closeTime: true,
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
      priceTier: p.application?.priceTier ?? null,
      capacity: p.application?.capacity ?? null,
      tables,
      areaSqm: p.application?.areaSqm ?? null,
      openTime: p.application?.openTime ?? null,
      closeTime: p.application?.closeTime ?? null,
      amenities: parseJsonArray(p.application?.amenitiesJson ?? fallbackVenue?.amenitiesJson),
      photos: parseJsonArray(p.application?.photosJson ?? fallbackVenue?.photosJson),
      fleetDescription: p.application?.fleetDescription ?? null,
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

  const kpis = [
    { label: "Təsdiqlənmiş partnyor", value: stats.partners, hint: "Qoşulda fəaliyyət göstərən məkan və tur şirkəti" },
    { label: "Canlı turlar", value: stats.activeTours, hint: "Bu an satışda olan aktiv turlar" },
    { label: "Aylıq qoşulma", value: stats.monthReservations, hint: "Mobil tətbiq üzərindən edilən rezervasiyalar" },
    { label: "Məşğulluq", value: `${stats.occupancy}%`, hint: "Dərc olunan turların oturacaq doluluğu" },
  ];

  const steps = [
    { n: "01", title: "Müraciət et", text: "Məkan və ya tur şirkəti formasını 5 dəqiqədə doldurun — müraciətiniz «Təsdiq gözləyir» statusuna düşür." },
    { n: "02", title: "Qoşul komandası yoxlayır", text: "Daxili yoxlama tamamlanandan sonra təsdiq kodu (QSL-XXXX-XX) e-poçtla göndərilir — 72 saat keçərlidir." },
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
    { q: "Vebsaytdan bilet ala bilərəmmi?", a: "Xeyr — Qoşul veb platforması tam B2B-dir. Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir. Vitrindəki «Qoşul tətbiqində aç» düyməsi sizi birbaşa tətbiqə yönləndirir (QR və ya deep link ilə)." },
    { q: "Partnyor profili nədən ibarətdir?", a: "Qeydiyyat formasında topladığımız məlumatlar — kateqoriya, ünvan, xəritə konumu, tutum, iş saatları, orta hesab, rahatlıqlar və yüklədiyiniz şəkillər — partnyorun ümumi profilini yaradır. Bu profil «Partnyorlar» səhifəsində ictimai vitrində yayımlanır." },
    { q: "Partnyor olmaq üçün nə lazımdır?", a: "Məkan (restoran, kafe, lounge) və ya tur şirkəti formalarından birini doldurun. Qoşul komandası müraciəti yoxlayır, təsdiqləndikdə e-poçtla təsdiq kodu (QSL-XXXX-XX) göndərilir. Kodla ilk girişdə şifrənizi yaradırsınız." },
    { q: "AI xidmətləri necə açılır?", a: "AI analiz və digər AI xidmətləri Pro abunəliyində açılır. Standart və Plus istifadəçiləri paketi yüksəltdikdə AI analiz dərhal panelində aktivləşir." },
    { q: "Veb panel mobil tətbiqlə necə sinxronlaşır?", a: "Hər ikisi eyni mərkəzli verilənlər bazasına qoşulub. Vebdə oturacağı bağlayan kimi 1 saniyədən az müddətdə tətbiqdə həmin oturacaq «Dolu» görünür — ayrıca sinxronizasiya yoxdur, tək baza var." },
    { q: "Yönləndirilən müştəri üzrə qəpik necə işləyir?", a: "Abunə paketinə əlavə olaraq, Qoşul tətbiqi vasitəsilə sizə yönləndirilən hər real müştəri üçün paketinizə uyğun qəpik ödənişi tətbiq olunur — detallar «Qiymətlər» bölməsindədir." },
  ];

  return (
    <PublicShell>
      {/* ============ HERO — Azərbaycan təbiəti foto fonu + Liquid Glass ============ */}
      <PhotoBackdrop src="/bg/hero-mountains.jpg" alt="" overlay="medium" speed={0.07}>
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 lg:px-8 lg:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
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
                minlərlə istifadəçi isə Qoşul tətbiqindən birbaşa sizə qoşulur.
              </p>
              <div className="mt-9 flex flex-wrap gap-4">
                <Link href="/qeydiyyat" className="btn-liquid sheen relative rounded-full px-8 py-4 text-base font-semibold text-white">
                  Partnyor kimi müraciət et →
                </Link>
                <Link href="/partnyorlar" className="glass-dark glass-dark-hover rounded-full px-8 py-4 text-base font-semibold text-white">
                  Partnyorları gör
                </Link>
              </div>
              <div className="mt-9 flex flex-wrap gap-3">
                {[
                  { v: `${stats.partners}`, l: "partnyor" },
                  { v: `${stats.activeTours}`, l: "canlı tur" },
                  { v: `${stats.monthReservations}`, l: "aylıq qoşulma" },
                ].map((s) => (
                  <span key={s.l} className="glass-dark rounded-2xl px-4 py-2.5">
                    <span className="font-display text-base font-extrabold text-white">{s.v}</span>
                    <span className="ml-1.5 text-xs font-medium text-white/70">{s.l}</span>
                  </span>
                ))}
              </div>
              <p className="mt-6 text-xs text-white/50">
                Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir.
              </p>
            </div>

            {/* Canlı şüşə interfeys önizləməsi — avtobus oturacaq xəritəsi */}
            <Parallax speed={0.05}>
              <div className="relative mx-auto max-w-md lg:mr-0">
                <SeatMapPreview />
              </div>
            </Parallax>
          </div>
        </div>
      </PhotoBackdrop>

      {/* KPI zolağı — hero-nun altına daşan şüşə kartlar */}
      <div className="relative z-20 mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="glass grid grid-cols-2 gap-2 rounded-[2rem] p-3 shadow-2xl lg:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-[1.4rem] bg-white/55 px-5 py-5 text-center ring-1 ring-white/80 transition-all duration-500 hover:bg-white/80">
                <div className="font-display text-3xl font-extrabold tracking-tight text-slate-900">{k.value}</div>
                <div className="mt-1 text-xs font-bold text-slate-500">{k.label}</div>
                <div className="mt-0.5 hidden text-[11px] leading-snug text-slate-400 sm:block">{k.hint}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      {/* ============ PARTNYORLAR — yalnız qeydiyyat məlumatları ============ */}
      <section id="partnyorlar" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Hazırkı partnyorlarımız</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  Partnyorların ümumi profilləri
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-500">
                  Yalnız qeydiyyatdan toplanan real məlumatlar: kateqoriya, ünvan, xəritə konumu,
                  tutum, iş saatları, orta hesab, seçilmiş xüsusiyyətlər və şəkil qalereyası.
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
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-300">Qoşulma axını</p>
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
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FDBA74" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v1.6M12 19.4V21M4.2 4.2l1.1 1.1M18.7 18.7l1.1 1.1M3 12h1.6M19.4 12H21M4.2 19.8l1.1-1.1M18.7 5.3l1.1-1.1" /><circle cx="12" cy="12" r="3.2" /></svg>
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
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-8 text-center text-sm text-slate-500">
              Sualınız qalıbsa müraciət edərkən yazın — dəstək komandamız sizə qayıdacaq. Paket detalları{" "}
              <Link href="/qiymetler" className="font-semibold text-green-700 underline underline-offset-2">Qiymətlər</Link> səhifəsindədir.
            </p>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
