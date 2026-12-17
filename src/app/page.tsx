import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PartnerCard, StaffAvatar, type PartnerShowcaseData, type StaffMember } from "@/components/public/Partners";
import { fmtAzn } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Ana səhifə məlumatı: partnyorlar + komandaları + canlı statistika.
// Zərif eniş (graceful fallback): DB xətası səhifəni yıxmır — boş vitrin göstərilir.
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
        owner: { select: { fullName: true, phone: true } },
        application: { select: { category: true, subcategory: true, addressText: true } },
        staff: {
          where: { fullName: { not: null } },
          orderBy: [{ isActive: "desc" }, { role: "asc" }],
          select: { id: true, fullName: true, position: true, photoUrl: true, bio: true, role: true, isActive: true },
        },
        venues: { where: { isPublished: true }, select: { id: true } },
        tours: { where: { status: "PUBLISHED", endDatetime: { gte: now } }, select: { id: true } },
      },
    }),
    prisma.reservation.count({ where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } } }),
    prisma.tour.count({ where: { status: "PUBLISHED", endDatetime: { gte: now } } }),
    prisma.tour.findMany({ where: { status: "PUBLISHED" }, select: { seats: { select: { status: true } } } }),
  ]);

  let totalSeats = 0, taken = 0;
  for (const t of publishedTours) for (const s of t.seats) { totalSeats++; if (s.status === "BOOKED") taken++; }
  const occupancy = totalSeats > 0 ? Math.round((taken / totalSeats) * 100) : 0;

  const partners: PartnerShowcaseData[] = partnerRows.map((p) => ({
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

  const staffTotal = partners.reduce((acc, p) => acc + p.staff.length, 0);

  return {
    partners,
    stats: { partners: partners.length, monthReservations, activeTours, occupancy, staffTotal },
  };
}

export default async function HomePage() {
  let payload: Awaited<ReturnType<typeof getData>> | null = null;
  try {
    payload = await getData();
  } catch (err) {
    console.error("[qosul] Ana səhifə DB xətası:", err);
  }
  const partners = payload?.partners ?? [];
  const stats = payload?.stats ?? { partners: 0, monthReservations: 0, activeTours: 0, occupancy: 0, staffTotal: 0 };

  // Hero vizualı üçün: bütün komandaların işçiləri bir lentədə
  const heroStaff: StaffMember[] = partners.flatMap((p) => p.staff).slice(0, 9);

  const kpis = [
    { label: "Təsdiqlənmiş Partnyor", value: stats.partners, hint: "Qoşulda fəaliyyət göstərən məkan və tur şirkəti" },
    { label: "Komandalarımız", value: stats.staffTotal, hint: "Partnyorların vitrində görünən işçi profilləri" },
    { label: "Canlı Turlar", value: stats.activeTours, hint: "Bu an satışda olan aktiv turlar" },
    { label: "Aylıq Qoşulma", value: stats.monthReservations, hint: "Mobil tətbiq üzərindən edilən rezervasiyalar" },
  ];

  const steps = [
    { n: 1, title: "Müraciət et", text: "Məkan və ya tur şirkəti formasını 5 dəqiqədə doldurun — müraciətiniz «Təsdiq gözləyir» statusuna düşür." },
    { n: 2, title: "Qoşul komandası yoxlayır", text: "Daxili yoxlama tamamlanandan sonra təsdiq kodu (QSL-XXXX-XX) e-poçtla göndərilir — 72 saat keçərlidir." },
    { n: 3, title: "Kodla ilk giriş", text: "Kod və e-poçtla birinci girişdə daimi şifrənizi yaradırsınız — kod təkistifadəlik olur." },
    { n: 4, title: "Panelə qoşul", text: "Turlar, avtobus oturacaqları, masalar və rezervasiyalar — hamısı bir paneldə, tətbiqlə real vaxt sinxron." },
  ];

  const faqs = [
    { q: "Vebsaytdan bilet ala bilərəmmi?", a: "Xeyr — Qoşul veb platforması tam B2B-dir. Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir. Vitrindəki «Qoşul tətbiqində aç» düyməsi sizi birbaşa tətbiqə yönləndirir (QR və ya deep link ilə)." },
    { q: "İşçi profilləri vitrində necə görünür?", a: "Partnyorun panelindəki «Tənzimləmələr → İşçilər» bölməsindən əlavə olunan hər işçi — adı, vəzifəsi, profil şəkli və qısa bioqrafiyası ilə birlikdə «Partnyorlar» səhifəsində ictimai vitrində yayımlanır. Beləcə komandanızın üzü istifadəçilərə açıq görünür." },
    { q: "Partnyor olmaq üçün nə lazımdır?", a: "Məkan (restoran, kafe, lounge) və ya tur şirkəti formalarından birini doldurun. Qoşul komandası müraciəti yoxlayır, təsdiqləndikdə e-poçtla təsdiq kodu (QSL-XXXX-XX) göndərilir. Kodla ilk girişdə şifrənizi yaradırsınız." },
    { q: "Təsdiq kodu nə qədər müddətə keçərlidir?", a: "Kod 72 saat ərzində keçərlidir, yalnız müraciətdə yazdığınız e-poçta bağlıdır və tək istifadəlikdir. Kodlar bazada açıq mətn kimi yox, SHA-256 hash şəklində saxlanılır." },
    { q: "Veb panel mobil tətbiqlə necə sinxronlaşır?", a: "Hər ikisi eyni mərkəzli verilənlər bazasına qoşulub. Vebdə oturacağı bağlayan kimi 1 saniyədən az müddətdə tətbiqdə həmin oturacaq «Dolu» görünür — ayrıca sinxronizasiya yoxdur, tək baza var." },
    { q: "Abunə komissiyası necədir?", a: "Qoşul veb üzərindən birbaşa abunə ödənişi qəbul edir — App Store və Google Play komissiyaları (15–30%) tətbiq edilmir. Paketləri «Qiymətlər» səhifəsində müqayisə edə bilərsiniz." },
  ];

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* ============ HERO — tünd yaşıl, mesh qradiyent, komanda vitrini ============ */}
      <section className="relative overflow-hidden bg-emerald-950">
        {/* Mesh orblar + tor */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-green-500/20 blur-3xl" />
          <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-orange-500/10 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.15]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "44px 44px" }}
          />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:px-8 lg:py-28">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-green-400/30 bg-green-400/10 px-3.5 py-1.5 text-xs font-semibold text-green-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
              </span>
              Partnyorlar və komandaları artıq vitrindədir
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
              Biznesini idarə et,<br />
              <span className="bg-gradient-to-r from-green-300 via-emerald-300 to-orange-300 bg-clip-text text-transparent">komandanı nümayiş et</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-emerald-100/80">
              Tur şirkətləri və məkanlar üçün vahid B2B idarəetmə mərkəzi. Partnyor profilinizdən komandanızın
              hər bir işçisi — şəkli, vəzifəsi və təcrübəsi ilə — ictimai vitrində görünür.
              Minlərlə istifadəçi isə Qoşul tətbiqindən birbaşa sizə qoşulur.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href="/qeydiyyat" className="rounded-2xl bg-green-500 px-7 py-4 text-base font-semibold text-emerald-950 shadow-lg shadow-green-500/25 transition hover:bg-green-400">
                Partnyor kimi müraciət et →
              </Link>
              <Link href="/partnyorlar" className="rounded-2xl border border-white/20 bg-white/5 px-7 py-4 text-base font-semibold text-white backdrop-blur transition hover:border-white/40 hover:bg-white/10">
                Partnyorları və komandaları gör
              </Link>
            </div>
            <p className="mt-5 text-xs text-emerald-200/50">
              Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir.
            </p>
          </div>

          {/* Hero sağ vizual — «Komanda» canlı lövhəsi (real işçi profilləri bazadan) */}
          <div className="relative hidden lg:block">
            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-green-500/20 text-green-300">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zm4 9a8 8 0 0 0-16 0 1 1 16 0z"/></svg>
                  </span>
                  <p className="text-sm font-semibold text-white">Komandalar — canlı profil</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-400/15 px-2.5 py-1 text-[11px] font-bold text-green-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
                  {stats.staffTotal} işçi profili
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {heroStaff.slice(0, 6).map((s, i) => (
                  <div key={s.id} className={`rounded-2xl border border-white/10 bg-white/[0.07] p-3 text-center transition hover:bg-white/[0.12] ${i === 5 ? "lg:hidden" : ""}`}>
                    <span className="mx-auto block w-fit">
                      <StaffAvatar member={s} size="md" />
                    </span>
                    <p className="mt-2 truncate text-[11px] font-bold leading-tight text-white">{s.fullName}</p>
                    <p className="truncate text-[10px] text-emerald-200/70">{s.position}</p>
                  </div>
                ))}
                {heroStaff.length === 0 && (
                  <div className="col-span-3 py-8 text-center text-sm text-emerald-200/60">
                    Komanda profilləri partnyor qoşulduqca burada görünəcək.
                  </div>
                )}
              </div>
              <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl bg-orange-500/10 px-4 py-3">
                <div className="flex -space-x-2.5">
                  {heroStaff.slice(0, 5).map((s) => (
                    <span key={s.id} className="rounded-full ring-2 ring-emerald-950/60" title={s.fullName ?? ""}>
                      <StaffAvatar member={s} size="sm" />
                    </span>
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-orange-200">
                  {partners.length} partnyor — {stats.staffTotal} işçi birbazada
                </p>
              </div>
            </div>

            {/* Mobil tətbiq mini-kartı — panelin ALTINDA, axında (örtmədən) */}
            <div className="mt-5 flex items-center gap-4">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-emerald-900/60 px-4 py-3 shadow-lg backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fdba74" strokeWidth="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>
                </span>
                <div>
                  <p className="text-xs font-bold text-white">Qoşul App</p>
                  <p className="text-[10px] text-emerald-100/70">Eyni baza — real vaxt sinxron</p>
                </div>
              </div>
              <span className="whitespace-nowrap rounded-full border border-green-400/25 bg-green-400/10 px-3 py-1.5 text-[11px] font-semibold text-green-300">
                Veb ↔ App sinxronu
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* KPI zolağı — hero-nun altına daşan ağ kartlar (hero overflow-hidden DIŞINDA, kəsilmir) */}
      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 rounded-3xl border border-slate-200 bg-white p-3 shadow-2xl lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-4 text-center transition hover:border-green-200 hover:bg-green-50/40">
              <div className="font-display text-3xl font-extrabold text-slate-900">{k.value}</div>
              <div className="mt-1 text-xs font-semibold text-slate-500">{k.label}</div>
              <div className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">{k.hint}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ============ PARTNYORLAR VƏ KOMANDALARI — əsas bölmə (turlar əvəzinə) ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">Hazırkı partnyorlarımız</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Partnyorlar və komandaları
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-500">
              Platformada fəaliyyət göstərən hər biznes — loqosu, təsdiq statusu, əlaqə şəxsi və bütün işçi
              profilləri (şəkil, vəzifə, təcrübə) ilə birlikdə. Komandaların üzü istifadəçilərə açıqdır.
            </p>
          </div>
          <Link href="/partnyorlar" className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50">
            Bütün partnyorlar →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {partners.map((p) => (
            <PartnerCard key={p.id} partner={p} />
          ))}
        </div>

        {partners.length === 0 && (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 px-8 py-16 text-center">
            <p className="font-display text-lg font-bold text-slate-700">Partnyorlar təsdiqləndikcə burada görünəcək</p>
            <p className="mt-2 text-sm text-slate-500">İlk məkan və tur şirkəti müraciəti gözləyir.</p>
          </div>
        )}
      </section>

      {/* ============ NECƏ İŞLƏYİR ============ */}
      <section id="nece-isleyir" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">Qoşulma axını</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Necə işləyir?</h2>
            <p className="mt-3 text-slate-500">Müraciət → Daxili yoxlama → Təsdiq kodu (e-poçtla) → Admin panel. Heç bir şirkət qeydiyyat formasını göndərən kimi avtomatik panelləşmir.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n} className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-green-50 transition-transform duration-300 group-hover:scale-[1.8]" />
                <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-green-700 to-green-500 font-display text-lg font-extrabold text-white shadow-md shadow-green-700/25">{s.n}</div>
                <h3 className="relative mt-4 font-display text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PAKET CTA ============ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-green-900 to-emerald-800">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-green-500/15 blur-3xl" />
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-300">Abunəlik</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Komissiyasız birbaşa veb ödəniş</h2>
          <p className="mx-auto mt-4 max-w-xl text-emerald-100/75">
            Abunə paketləri Başlanğıc, Biznes Pro (ən populyar) və Korporativ səviyyələrindədir —
            qiymətlər Qoşul komandası tərəfindən dəyişdirilə bilər.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/qiymetler" className="rounded-2xl bg-orange-500 px-7 py-4 text-base font-semibold text-white shadow-lg shadow-orange-900/30 transition hover:bg-orange-400">
              Paketləri müqayisə et →
            </Link>
            <span className="text-sm text-emerald-100/60">Başlanğıc paket {fmtAzn(49)}/ay-dan</span>
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section id="faq" className="scroll-mt-20 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-green-700">Suallar</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Tez-tez verilən suallar</h2>
          <div className="mt-10 space-y-3">
            {faqs.map((f, i) => (
              <details key={i} className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:border-slate-300 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-bold text-slate-900">
                  {f.q}
                  <span className="shrink-0 rounded-full bg-green-700/5 p-1 text-green-700 transition-transform duration-300 group-open:rotate-45">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-slate-500">
            Sualınız qalıbsa müraciət edərkən yazın — komandamız sizə qayıdacaq. Son qiymət {fmtAzn(49)}-dan başlayır, paket detalları <Link href="/qiymetler" className="font-semibold text-green-700 underline underline-offset-2">Qiymətlər</Link> səhifəsindədir.
          </p>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
