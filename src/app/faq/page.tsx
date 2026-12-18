import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";

export const metadata: Metadata = {
  title: "FAQ — Tez-tez verilən suallar",
  description:
    "Qoşul B2B platforması haqqında suallar: kodla giriş, qəpik hesablaması, avtobus oturacaqları, QR check-in, şəkil limitləri, paket dəyişikliyi və digər suallar.",
};

const FAQS: { q: string; a: string }[] = [
  {
    q: "Vebsaytdan bilet ala bilərəmmi?",
    a: "Xeyr — Qoşul veb platforması tam B2B-dir. Adi istifadəçi üçün səbət, bilet alma və ya rezervasiya vebsaytda yoxdur. Rezervasiya və ödənişlər yalnız Qoşul mobil tətbiqi (B2C) üzərindən həyata keçirilir; vebdəki hər düymə «Qoşul tətbiqində aç» şəklində tətbiqə yönləndirir (QR və ya deep link ilə).",
  },
  {
    q: "Partnyor olmaq üçün nə lazımdır?",
    a: "«Qeydiyyat» səhifəsindəki məkan (restoran, kafe, lounge və s.) və ya tur şirkəti formalarından birini doldurun — müraciət təxminən 5 dəqiqə çəkir. Müraciətiniz «Təsdiq gözləyir» statusuna düşür, Qoşul komandası daxili yoxlama aparır və təsdiqləndikdən sonra e-poçtunuza QSL-XXXX-XX təsdiq kodu göndərilir.",
  },
  {
    q: "Kodla giriş (QSL-XXXX-XX) necə işləyir?",
    a: "Təsdiq kodu 72 saat yararlıdır, tək istifadəlikdir və yalnız müraciətdə göstərdiyiniz e-poçta bağlıdır — üçüncü şəxslərə ötürülmür. Kodu və e-poçtunuzu «Giriş» səhifəsinin birinci tabında daxil edərək daimi şifrənizi yaradırsınız, kod bağlanır və hesabınız hazır olur. Kodlar bazada yalnız SHA-256 hash şəklində saxlanılır; 5 səhv cəhddən sonra 15 dəqiqəlik müvəqqəti blok tətbiq olunur (rate limiting).",
  },
  {
    q: "Yönləndirilən müştəri üzrə qəpik ödənişi necə hesablanır?",
    a: "Abunə paketinizə əlavə olaraq, Qoşul tətbiqi vasitəsilə sizə yönləndirilən hər real müştəri üçün paketinizə uyğun qəpik ödənişi tətbiq olunur. Məkanlarda: Standart 20, Plus 30, Pro 50 qəpik; tur şirkətlərində: Standart və Pro 50 qəpik. Tətbiqdən gəlməyən, öz qonaqlarınız üçün ödəniş yoxdur — hesablamaya yalnız tətbiq üzərindən təsdiqlənmiş real yönləndirmələr daxildir.",
  },
  {
    q: "Avtobus oturacaq xəritəsi necə idarə olunur?",
    a: "Turunuzu yaratdıqda avtobus növünü seçirsiniz (20 yerlik Sprinter, 28/32 yerlik midibus, 45–50 yerlik avtobus) — oturacaq xəritəsi avtomatik yaranır. Hər oturacaq 4 statusda olur: Boş, Müvəqqəti saxlanılıb (5 dəqiqəlik HOLD), Rezerv edilib (tətbiqdən) və Oflayn bağlanıb. Oflayn satdığınız yerləri bir kliklə bağlayırsınız — dəyişiklik 1 saniyədən az müddətdə tətbiqdə görünür. Eyni saniyədə gələn paralel rezervasiya sorğularından yalnız biri keçir, digərləri 409 alır (race qoruması).",
  },
  {
    q: "QR check-in necə işləyir?",
    a: "Rezervasiya təsdiqləndikdə müştəriyə QR bilet göndərilir. Tədbir günü partnyor «Rezervasiyalar» bölməsində QR kodu skan edir (və ya siyahıdan müştərini seçir) — rezervasiya «İştirak etdi / Gəldi» statusuna keçir və oturacaq müvəqqəti bloklanır. İştirakçı siyahısını Excel formatında bir kliklə ixrac edə bilərsiniz.",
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
      <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Suallar</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Tez-tez verilən suallar
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-500">
              Kodla giriş, qəpik hesablaması, avtobus oturacaqları, QR check-in, şəkil limitləri və paket
              dəyişikliyi — partnyorların ən çox soruşduğu mövzular.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 space-y-3">
          {FAQS.map((f, i) => (
            <Reveal key={i} delay={Math.min(i * 50, 300)}>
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
          <div className="glass mt-10 rounded-[2rem] p-6 text-center">
            <p className="text-sm leading-relaxed text-slate-500">
              Sualınız burada yoxdur? Bizimlə{" "}
              <Link href="/elaqe" className="font-semibold text-green-700 underline underline-offset-2">
                əlaqə səhifəsindən
              </Link>{" "}
              əlaqə saxlayın — dəstək komandamız 1 iş günü ərzində cavab verir. Qiymət və paket detalları{" "}
              <Link href="/qiymetler" className="font-semibold text-green-700 underline underline-offset-2">
                Qiymətlər
              </Link>{" "}
              səhifəsində, tam hüquqi şərtlər isə{" "}
              <Link href="/muqavile" className="font-semibold text-green-700 underline underline-offset-2">
                Müqavilə şərtləri
              </Link>{" "}
              səhifəsindədir.
            </p>
          </div>
        </Reveal>
      </main>
    </PublicShell>
  );
}
