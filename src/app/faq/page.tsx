import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Headset, Mail, MessageCircleQuestion, Plus, Sparkles } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { ContactForm } from "@/components/public/ContactForm";

export const metadata: Metadata = {
  title: "FAQ & Əlaqə — Tez-tez verilən suallar",
  description:
    "Qoshul haqqında suallar: kodla giriş, qəpik hesablaması, avtobus oturacaqları, QR check-in, şəkil limitləri, paket dəyişikliyi — və cavab tapmadınızsa birbaşa əlaqə.",
};

const FAQS: { q: string; a: string }[] = [
  {
    q: "Vebsaytdan bilet ala bilərəmmi?",
    a: "Xeyr — Qoshul veb platforması tam B2B-dir. Adi istifadəçi üçün səbət, bilet alma və ya rezervasiya vebsaytda yoxdur. Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi (B2C) üzərindən həyata keçirilir; vebdəki hər düymə «Qoshul tətbiqində aç» şəklində tətbiqə yönləndirir (QR və ya deep link ilə).",
  },
  {
    q: "Partnyor olmaq üçün nə lazımdır?",
    a: "«Qeydiyyat» səhifəsindəki məkan (restoran, kafe, lounge və s.) və ya tur şirkəti formalarından birini doldurun — müraciət təxminən 5 dəqiqə çəkir. Müraciətiniz «Təsdiq gözləyir» statusuna düşür, Qoshul komandası daxili yoxlama aparır və təsdiqləndikdən sonra e-poçtunuza QSL-XXXX-XX təsdiq kodu göndərilir.",
  },
  {
    q: "Kodla giriş (QSL-XXXX-XX) necə işləyir?",
    a: "Təsdiq kodu 72 saat yararlıdır, tək istifadəlikdir və yalnız müraciətdə göstərdiyiniz e-poçta bağlıdır — üçüncü şəxslərə ötürülmür. Kodu və e-poçtunuzu «Giriş» səhifəsinin birinci tabında daxil edərək daimi şifrənizi yaradırsınız, kod bağlanır və hesabınız hazır olur. Kodlar bazada yalnız SHA-256 hash şəklində saxlanılır; 5 səhv cəhddən sonra 15 dəqiqəlik müvəqqəti blok tətbiq olunur (rate limiting).",
  },
  {
    q: "Yönləndirilən müştəri üzrə qəpik ödənişi necə hesablanır?",
    a: "Abunə paketinizə əlavə olaraq, Qoshul tətbiqi vasitəsilə sizə yönləndirilən hər real müştəri üçün paketinizə uyğun qəpik ödənişi tətbiq olunur. Qiymət siyasəti məkanlar və tur şirkətləri üçün tam eynidir: Standart (0 AZN/ay) 50 qəpik, Plus (25 AZN/ay) 40 qəpik, Pro / VIP Premium (50 AZN/ay) 50 qəpik. Tətbiqdən gəlməyən, öz qonaqlarınız üçün ödəniş yoxdur — hesablamaya yalnız tətbiq üzərindən təsdiqlənmiş real yönləndirmələr daxildir.",
  },
  {
    q: "Avtobus oturacaq xəritəsi necə idarə olunur?",
    a: "Turunuzu yaratdıqda avtobus növünü seçirsiniz (20 yerlik Sprinter, 28/32 yerlik midibus, 45–50 yerlik avtobus) — oturacaq xəritəsi avtomatik yaranır. Hər oturacaq 4 statusda olur: Boş, Müvəqqəti saxlanılıb (5 dəqiqəlik HOLD), Rezerv edilib (tətbiqdən) və Oflayn bağlanıb. Oflayn satdığınız yerləri bir kliklə bağlayırsınız — dəyişiklik 1 saniyədən az müddətdə tətbiqdə görünür. Eyni saniyədə gələn paralel rezervasiya sorğularından yalnız biri keçir, digərləri 409 alır (race qoruması).",
  },
  {
    q: "QR check-in necə işləyir?",
    a: "Partnyorun özünəməxsus, sabit QR kodu var. Müştəri girişdə bu QR-i telefonla oxuyur, adını yazır və gəlişi təsdiqləyir — partnyor panelində «QR ilə gəldi» siyahısı real vaxtda yenilənir. Kamera ilə bilet oxutma və əl ilə token daxil etmə ləğv edilib; QR kodu hər partnyor üçün ayrıca yaradılır və təhlükəsiz saxlanılır.",
  },
  {
    q: "Abunəliyi necə ödəyirəm?",
    a: "Qoshul-da onlayn kart ödənişi yoxdur. Paneldə paketi seçib «Ödəniş məlumatı al» düyməsini basırsınız; Qoshul komandası bank kartı məlumatlarını rəsmi e-poçtla göndərir. Köçürməni etdikdən sonra çekinizi həmin e-poçta cavab olaraq və ya paneldəki «Çek göndərdim» forması ilə göndərirsiniz. Super Admin çeki təsdiqləyən kimi abunəliyiniz düz 30 gün ACTIVE olur. Ödəniş təsdiqlənənə qədər status «Çek yoxlanılır (Təsdiq gözləyir)» görünür.",
  },
  {
    q: "Müraciət zamanı neçə şəkil yükləyə bilərəm?",
    a: "Qeydiyyat formasında maksimum 6 şəkil, hər şəkil 5 MB-a qədər yüklənə bilər. Şəkillər partnyor profilinizin ümumi vitrin görünüşünü yaradır; Standart paketdə sadə görünüş, Plus paketdə şəkil qalereyası və geniş təsvir, Pro paketdə isə genişləndirilmiş qalereya açılır.",
  },
  {
    q: "Abunə paketini sonradan dəyişə bilərəmmi?",
    a: "Bəli. Panelinizdəki «Abunəlik və Ödənişlər» bölməsindən istənilən vaxt paketi yüksəldə və ya dəyişə bilərsiniz — məsələn, Standartdan Plus-a keçid dərhal aktivləşir, şəkil qalereyası və geniş təsvir açılır. Pro-ya keçdikdə AI analiz və digər AI xidmətləri dərhal panelinizdə görünür.",
  },
  {
    q: "Veb panel mobil tətbiqlə necə sinxronlaşır?",
    a: "Ayrıca sinxronizasiya yoxdur — veb panel və mobil tətbiq eyni mərkəzli verilətlər bazasına qoşulub (Single Source of Truth). Vebdə oturacağı bağlayan kimi dəyişiklik 1 saniyədən az müddətdə tətbiqdə görünür; əksinə, tətbiqdə edilən rezervasiya paneldəki canlı fəaliyyət lentinə dərhal düşür.",
  },
  {
    q: "Hesabım nə üçün dayandırıla (Suspend) bilər?",
    a: "Qayda pozuntularında: qiymət məlumatının real olmaması, boş yer sayının qəsdən şişirdilməsi, saxta elan, təsdiq kodunun üçüncü şəxsə verilməsi və ya ödəniş öhdəliyinin uzunmüddətli gecikməsi. Əvvəlcə xəbərdarlıq edilir, pozuntu davam edərsə hesab dayandırılır — bu zaman yalnız Abunəlik və Profil bölmələri açıq qalır. Suspendi ləğv etmək üçün Super Admin ilə əlaqə saxlayırsınız.",
  },
  {
    q: "AI xidmətləri necə açılır?",
    a: "AI Analiz, AI Tövsiyələr və digər AI alətləri Pro abunəliyində açılır: rezervasiyalar, doluluq saatları və təkrarlanan axınlar avtomatik təhlil olunur, kampaniya saatı və elan mətni üçün tövsiyələr formalaşır. Standart və Plus istifadəçiləri paketi yüksəltdikdə AI funksiyaları dərhal aktivləşir.",
  },
  {
    q: "İşçi (staff) hesabları necə idarə olunur?",
    a: "Panelinizin «Profil & İşçilər» bölməsindən əlavə istifadəçi hesabları yarada bilərsiniz — Pro paketdə 3 işçi hesabı daxildir. Hər işçi e-poçt və şifrə ilə daxil olur və yalnız partnyor panelinə çıxış alır — Super Admin və partnyor səlahiyyətləri ayrı saxlanılır (RBAC).",
  },
];

export default function FaqPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Üst: FAQ */}
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Dəstək</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              FAQ & Əlaqə
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-500">
              Partnyorların ən çox soruşduğu suallar — kodla giriş, qəpik hesablaması, avtobus oturacaqları,
              QR check-in, şəkil limitləri və paket dəyişikliyi. Cavab tapmadınızsa aşağıdakı formadan bizə yazın.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <a href="#contact" className="btn-glass rounded-full px-5 py-2.5 text-sm font-semibold text-slate-700">
                Birbaşa əlaqə
              </a>
              <Link href="/qeydiyyat" className="btn-liquid sheen relative rounded-full px-5 py-2.5 text-sm font-semibold text-white">
                Partnyor ol
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-3 md:grid-cols-2">
          {FAQS.map((f, i) => (
            <Reveal key={f.q} delay={Math.min(i * 45, 280)}>
              <details className="glass group h-full rounded-[1.5rem] p-5 transition-all duration-500 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-start justify-between gap-4 text-sm font-bold text-slate-900">
                  <span className="leading-snug">{f.q}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-700 transition-transform duration-300 group-open:rotate-45">
                    <Plus size={13} aria-hidden />
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-500">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>

        {/* Alt: Əlaqə */}
        <section id="contact" className="mt-16 scroll-mt-24">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-600">Əlaqə</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Sualınıza cavab tapmadınız?
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                Formu doldurun — müraciətiniz Qoshul dəstək komandasına birbaşa çatır və 1 iş günü ərzində cavablanır.
              </p>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <Reveal delay={40}>
              <ContactForm />
            </Reveal>
            <div className="space-y-4">
              <Reveal delay={90}>
                <div className="glass rounded-[1.75rem] p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                      <Mail size={20} aria-hidden />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">Rəsmi e-poçt</h3>
                      <a href="mailto:info@qoshul.com" className="text-sm font-semibold text-green-700 underline underline-offset-2">
                        info@qoshul.com
                      </a>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">
                    B2B müraciətlər, texniki dəstək və partnyorluq üçün rəsmi ünvan.
                  </p>
                </div>
              </Reveal>
              <Reveal delay={140}>
                <div className="glass rounded-[1.75rem] p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                      <Clock size={20} aria-hidden />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">İş saatları</h3>
                      <p className="text-sm font-semibold text-slate-700">B.e – C.b • 09:00 – 18:00</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">
                    Şənbə, bazar və bayram günləri müraciətlər növbəli iş günündə cavablanır (Bakı vaxtı).
                  </p>
                </div>
              </Reveal>
              <Reveal delay={190}>
                <div className="glass rounded-[1.75rem] p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                      <Headset size={20} aria-hidden />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">Cavab vaxtı</h3>
                      <p className="text-sm font-semibold text-slate-700">1 iş günü</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">
                    Hər müraciətə 1 iş günü ərzində cavab verilir. Texniki təcili hallarda mövzuda «Texniki dəstək» seçin.
                  </p>
                </div>
              </Reveal>
              <Reveal delay={240}>
                <div className="glass rounded-[1.75rem] p-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                      <MessageCircleQuestion size={20} aria-hidden />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">Partnyor olmaq istəyirsiniz?</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-500">
                        Müraciət forması 5 dəqiqə çəkir — yoxlamadan keçdikdən sonra təsdiq kodu e-poçtla gəlir.
                      </p>
                      <Link href="/qeydiyyat" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-green-700 hover:underline">
                        Qeydiyyatdan keç <ArrowRight size={14} aria-hidden />
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>

          <Reveal className="mt-8">
            <div className="glass mx-auto flex max-w-3xl flex-col items-center justify-between gap-4 rounded-[2rem] p-6 text-center sm:flex-row sm:text-left">
              <div className="flex items-center gap-3">
                <Sparkles size={20} className="shrink-0 text-orange-500" aria-hidden />
                <p className="text-sm leading-relaxed text-slate-500">
                  Qiymət və paket detalları <Link href="/qiymetler" className="font-semibold text-green-700 underline underline-offset-2">Qiymətlər</Link>,
                  tam hüquqi şərtlər isə <Link href="/muqavile" className="font-semibold text-green-700 underline underline-offset-2">Müqavilə şərtləri</Link> səhifəsindədir.
                </p>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
    </PublicShell>
  );
}
