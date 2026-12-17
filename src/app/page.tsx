import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { QosulMascots } from "@/components/ui/Logo";
import { TourCard, VenueCard } from "@/components/public/Cards";
import { fmtAzn } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function getData() {
  // Prisma zənciri dinamik yüklənir — modul-səviyyəli qəza (mühərrik tapılmır və s.)
  // bütün səhifəni yıxmır, xəta try/catch-də yaxlanır.
  const [{ prisma }, { sweepExpiredHolds }] = await Promise.all([import("@/lib/prisma"), import("@/lib/seats")]);
  await sweepExpiredHolds();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [tours, venues, partners, monthReservations, activeEvents, publishedTours] = await Promise.all([
    prisma.tour.findMany({
      where: { status: "PUBLISHED", endDatetime: { gte: now } },
      orderBy: { startDatetime: "asc" },
      take: 3,
      include: { partner: { select: { name: true, verifiedBadge: true } }, busLayout: { select: { totalSeats: true } }, seats: { select: { status: true } } },
    }),
    prisma.venue.findMany({
      where: { isPublished: true },
      orderBy: { currentAvailableSeats: "desc" },
      take: 3,
      include: { partner: { select: { name: true, verifiedBadge: true } } },
    }),
    prisma.partner.count({ where: { status: "ACTIVE" } }),
    prisma.reservation.count({ where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } } }),
    prisma.tour.count({ where: { status: "PUBLISHED", endDatetime: { gte: now } } }),
    prisma.tour.findMany({ where: { status: "PUBLISHED" }, select: { seats: { select: { status: true } } } }),
  ]);

  let totalSeats = 0, taken = 0;
  for (const t of publishedTours) for (const s of t.seats) { totalSeats++; if (s.status === "BOOKED") taken++; }
  const occupancy = totalSeats > 0 ? Math.round((taken / totalSeats) * 100) : 0;

  return { tours, venues, stats: { partners, monthReservations, activeEvents, occupancy } };
}

export default async function HomePage() {
  // Zərif eniş (graceful fallback): DB xətası səhifəni yıxmır — boş vitrin
  // göstərilir, xəta isə server loguna düşür (istifadəçi HTML-ində açıqlanmır).
  let payload: Awaited<ReturnType<typeof getData>> | null = null;
  try {
    payload = await getData();
  } catch (err) {
    console.error("[qosul] Ana səhifə DB xətası:", err);
  }
  const tours = payload?.tours ?? [];
  const venues = payload?.venues ?? [];
  const stats = payload?.stats ?? { partners: 0, monthReservations: 0, activeEvents: 0, occupancy: 0 };

  const kpis = [
    { label: "Aktiv Turlar və Tədbirlər", value: stats.activeEvents + venues.length, hint: "Platformada hazırda görünən canlı tədbir sayı" },
    { label: "Təsdiqlənmiş Partnyorlar", value: stats.partners, hint: "Qoşulda fəaliyyət göstərən məkan və tur şirkəti" },
    { label: "Aylıq İstifadəçi Qoşulması", value: stats.monthReservations, hint: "Mobil tətbiq üzərindən edilən rezervasiya və müraciətlər" },
    { label: "Orta Doluluq Artımı", value: `${stats.occupancy}%`, hint: "Boş yerlərin canlı yayımlanması sayəsində əldə edilən nəticə" },
  ];

  const steps = [
    { n: 1, title: "Müraciət et", text: "Məkan və ya tur şirkəti formasını 5 dəqiqədə doldurun — müraciətiniz «Təsdiq gözləyir» statusuna düşür." },
    { n: 2, title: "Qoşul komandası yoxlayır", text: "Daxili yoxlama tamamlanandan sonra təsdiq kodu (QSL-XXXX-XX) e-poçtla göndərilir — 72 saat keçərlidir." },
    { n: 3, title: "Kodla ilk giriş", text: "Kod və e-poçtla birinci girişdə daimi şifrənizi yaradırsınız — kod təkistifadəlik olur." },
    { n: 4, title: "Panelə qoşul", text: "Turlar, avtobus oturacaqları, masalar və rezervasiyalar — hamısı bir paneldə, tətbiqlə real vaxt sinxron." },
  ];

  const faqs = [
    { q: "Vebsaytdan bilet ala bilərəmmi?", a: "Xeyr — Qoşul veb platforması tam B2B-dir. Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir. Vitrindəki «Qoşul tətbiqində aç» düyməsi sizi birbaşa tətbiqə yönləndirir (QR və ya deep link ilə)." },
    { q: "Partnyor olmaq üçün nə lazımdır?", a: "Məkan (restoran, kafe, lounge) və ya tur şirkəti formalarından birini doldurun. Qoşul komandası müraciəti yoxlayır, təsdiqləndikdə e-poçtla təsdiq kodu (QSL-XXXX-XX) göndərilir. Kodla ilk girişdə şifrənizi yaradırsınız." },
    { q: "Təsdiq kodu nə qədər müddətə keçərlidir?", a: "Kod 72 saat ərzində keçərlidir, yalnız müraciətdə yazdığınız e-poçta bağlıdır və tək istifadəlikdir. Kodlar bazada açıq mətn kimi yox, SHA-256 hash şəklində saxlanılır." },
    { q: "Veb panel mobil tətbiqlə necə sinxronlaşır?", a: "Hər ikisi eyni mərkəzli verilənlər bazasına qoşulub. Vebdə oturacağı bağlayan kimi 1 saniyədən az müddətdə tətbiqdə həmin oturacaq «Dolu» görünür — ayrıca sinxronizasiya yoxdur, tək baza var." },
    { q: "Abunə komissiyası necədir?", a: "Qoşul veb üzərindən birbaşa abunə ödənişi qəbul edir — App Store və Google Play komissiyaları (15–30%) tətbiq edilmir. Paketləri «Qiymətlər» səhifəsində müqayisə edə bilərsiniz." },
  ];

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* HERO — Bölmə 4.1 */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
              Tur şirkətləri və məkanlar üçün vahid B2B mərkəz
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Biznesini Qoşul ilə idarə et, <span className="text-green-700">boş yerlərini</span> canlı doldur
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Tur şirkətləri və məkanlar üçün vahid B2B idarəetmə mərkəzi. Turlarınızı və boş masalarınızı
              bir paneldən paylaşın — minlərlə istifadəçi Qoşul mobil tətbiqindən birbaşa sizə qoşulsun.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/qeydiyyat" className="rounded-xl bg-green-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-green-800">
                Partnyor kimi müraciət et →
              </Link>
              <Link href="/giris" className="rounded-xl border-2 border-orange-500 bg-white px-6 py-3.5 text-base font-semibold text-orange-600 transition hover:bg-orange-50">
                Təsdiq kodum var
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi üzərindən həyata keçirilir.
            </p>
          </div>

          {/* Veb ↔ App sinxronizasiya vizualı */}
          <div className="relative hidden pb-14 lg:block">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <span className="h-3 w-3 rounded-full bg-red-400" /><span className="h-3 w-3 rounded-full bg-amber-400" /><span className="h-3 w-3 rounded-full bg-green-500" />
                <span className="ml-3 text-xs font-semibold text-slate-500">Qoşul Admin Panel — Avtobus oturacaq xəritəsi</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5 p-4">
                {Array.from({ length: 24 }).map((_, i) => {
                  const state = i === 3 || i === 11 || i === 19 ? "booked" : i === 7 ? "hold" : i === 15 ? "off" : "free";
                  const cls = {
                    free: "bg-green-100 border border-green-600/40 text-green-900",
                    hold: "bg-amber-100 border border-amber-500/50 text-amber-900",
                    booked: "bg-orange-500 border border-orange-600 text-white",
                    off: "bg-slate-400 border border-slate-500 text-white",
                  }[state];
                  return <div key={i} className={`flex h-10 items-center justify-center rounded-lg text-xs font-bold ${cls}`}>{i + 1}</div>;
                })}
              </div>
              <div className="mx-4 mb-4 flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs text-orange-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-orange-500" />
                Əli M. — Qəbələ turu — Oturacaq #12 rezerv edildi — 2 dəq əvvəl
              </div>
            </div>
            {/* Mobil tətbiq önizləməsi — panelin sağ alt küncünə süngüləşir (oturacaqları örtmür) */}
            <div className="absolute -bottom-1 right-2 w-36 rotate-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-md">
              <div className="flex h-20 items-center justify-center rounded-xl bg-blue-50 text-3xl">📱</div>
              <p className="mt-2 text-center text-[10px] font-semibold text-slate-500">Qoşul mobil tətbiq — eyni baza, real vaxt</p>
            </div>
          </div>
        </div>
      </section>

      {/* SOSİAL SÜBUT — Bölmə 4.2 (4 KPI kartı, bazadan dinamik) */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
              <div className="text-3xl font-extrabold text-slate-900">{k.value}</div>
              <div className="mt-1 text-sm font-semibold text-slate-700">{k.label}</div>
              <div className="mt-1 hidden text-xs leading-relaxed text-slate-400 sm:block">{k.hint}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CANLI TURLAR VİTRİNİ (read-only + deep link) */}
      {tours.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Canlı turlar</h2>
              <p className="mt-1 text-sm text-slate-500">Bax — burada artıq real aktivlik var. Bu turlara istifadəçilər Qoşul tətbiqindən qoşulur.</p>
            </div>
            <Link href="/turlar" className="hidden rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:block">Hamısına bax →</Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((t) => (
              <TourCard
                key={t.id}
                tour={{
                  id: t.id,
                  title: t.title,
                  partnerName: t.partner.name,
                  verified: t.partner.verifiedBadge,
                  category: t.category,
                  city: t.city,
                  priceAzn: t.priceAzn,
                  startDatetime: t.startDatetime.toISOString(),
                  coverUrl: t.coverUrl,
                  totalSeats: t.busLayout?.totalSeats ?? 0,
                  availableSeats: t.seats.filter((s) => s.status === "AVAILABLE").length,
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* CANLI MƏKANLAR VİTRİNİ */}
      {venues.length > 0 && (
        <section className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Canlı məkanlar</h2>
                <p className="mt-1 text-sm text-slate-500">Restoran, kafe və lounge-lar — boş yerləri canlı yayımlanır.</p>
              </div>
              <Link href="/mekanlar" className="hidden rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:block">Hamısına bax →</Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {venues.map((v) => (
                <VenueCard
                  key={v.id}
                  venue={{
                    id: v.id,
                    name: v.name,
                    partnerName: v.partner.name,
                    verified: v.partner.verifiedBadge,
                    category: v.category,
                    city: v.city,
                    priceTier: v.priceTier,
                    openTime: v.openTime,
                    closeTime: v.closeTime,
                    coverUrl: v.photosJson ? JSON.parse(v.photosJson)[0] ?? null : null,
                    availableSeats: v.currentAvailableSeats,
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NECƏ İŞLƏYİR */}
      <section id="nece-isleyir" className="scroll-mt-20 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold text-slate-900">Necə işləyir?</h2>
            <p className="mt-3 text-slate-500">Müraciət → Daxili yoxlama → Təsdiq kodu (e-poçtla) → Admin panel. Heç bir şirkət qeydiyyat formasını göndərən kimi avtomatik panelləşmir.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-700 text-lg font-extrabold text-white">{s.n}</div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex justify-center">
            <QosulMascots className="opacity-90" />
          </div>
        </div>
      </section>

      {/* PAKETLƏRƏ KEÇİD */}
      <section className="border-t border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-slate-900">Komissiyasız birbaşa veb ödəniş</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-500">
            Abunə paketləri Başlanğıc, Biznes Pro (ən populyar) və Korporativ səviyyələrindədir —
            qiymətlər Qoşul komandası tərəfindən dəyişdirilə bilər.
          </p>
          <Link href="/qiymetler" className="mt-6 inline-block rounded-xl bg-orange-500 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-orange-600">
            Paketləri müqayisə et →
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-extrabold text-slate-900">Tez-tez verilən suallar</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <details key={i} className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-bold text-slate-900">
                  {f.q}
                  <span className="shrink-0 text-slate-400 transition group-open:rotate-45">＋</span>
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
