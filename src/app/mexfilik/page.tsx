import type { Metadata } from "next";
import Link from "next/link";
import { Camera, Database, Eye, KeyRound, Lock, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { BulletList, InfoCard, LegalCard, LegalHero, LegalSectionHeader } from "@/components/public/Legal";

export const metadata: Metadata = {
  title: "Məxfilik Siyasəti və Məlumatların Qorunması",
  description:
    "Qoshul B2B platformasında toplanan məlumatlar, onların istifadə məqsədi, təhlükəsizlik tədbirləri (şifrələnmiş kodlar, RBAC, rate-limiting) və partnyorun məlumat hüquqları.",
};

export default function MexfilikPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 pt-2 sm:px-6 lg:px-8">
        <LegalHero
          kicker="Hüquqi Baza"
          title="Məxfilik Siyasəti və Məlumatların Qorunması"
          intro="Bu siyasət Qoshul B2B platformasında qeydiyyat zamanı hansı məlumatların toplandığını, bu məlumatların necə istifadə edildiyini, hansı təhlükəsizlik tədbirlərinin görüldüyünü və partnyorun öz məlumatları üzrə hüquqlarını izah edir."
          updated="Son yenilənmə: Dekabr 2026"
        />

        {/* ============ 1. TOPLANAN MƏLUMATLAR ============ */}
        <Reveal className="mt-12">
          <LegalCard>
            <LegalSectionHeader n="1" title="Qeydiyyat zamanı toplanan məlumatlar" icon={Database} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Partnyor müraciəti forması vasitəsilə yalnız aşağıdakı məlumatlar toplanır — heç bir məlumat
              partnyorun razılığı olmadan kənar mənbələrdən cəlb edilmir:
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <InfoCard icon={UserRound} tone="green" title="Şirkət məlumatları">
                <p>Şirkət (məkan və ya tur şirkəti) adı, kateqoriya və alt-kateqoriyası.</p>
              </InfoCard>
              <InfoCard icon={Lock} tone="orange" title="Əlaqə məlumatları">
                <p>Rəsmi e-poçt ünvanı, telefon nömrəsi və tam təmsilçi adı.</p>
              </InfoCard>
              <InfoCard icon={MapPin} tone="green" title="Ünvan və xəritə pini">
                <p>Ünvan mətni və xəritə üzərində qoyulan dəqiq konum (lat/lng koordinatları).</p>
              </InfoCard>
              <InfoCard icon={Camera} tone="orange" title="Şəkillər və tutum">
                <p>Yüklənən şəkillər (maksimum 6 ədəd), tutum, iş saatları, orta hesab dəyəri və rahatlıq teqləri.</p>
              </InfoCard>
            </div>
          </LegalCard>
        </Reveal>

        {/* ============ 2. İSTİFADƏ MƏQSƏDİ ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="2" title="Məlumatların istifadə məqsədi" icon={Eye} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Toplanan məlumatlar <strong className="font-semibold text-slate-700">yalnız</strong> platforma
              daxilində xidmət göstərilməsi və vitrin—tətbiq əlaqəsi üçün istifadə olunur:
            </p>
            <BulletList
              items={[
                "Partnyor profilinin ictimai vitrində («Partnyorlar», «Turlar», «Məkanlar» səhifələrində) yayımlanması — kateqoriya, ünvan, iş saatları, şəkil qalereyası.",
                "Mobil tətbiqdə elanların və turların istifadəçilərə çatdırılması; onların sizə yönləndirilməsi üçün əlaqə kanallarının (telefon, xəritə konumu) göstərilməsi.",
                "Panel daxilində idarəetmə: rezervasiyaların, oturacaq xəritələrinin və abunəliyin sizinlə əlaqələndirilməsi.",
                <>
                  Məlumatlar üçüncü tərəflərə <strong className="font-semibold text-slate-700">satılmır və ya
                  verilimir</strong> — yalnız qanunla tələb olunan hallar istisnadır.
                </>,
                "Bazarlıq məqsədli kütləvi e-poçt kampaniyaları aparılmır; partnyora yalnız onun hesabı ilə bağlı bildirişlər göndərilir.",
              ]}
            />
          </LegalCard>
        </Reveal>

        {/* ============ 3. TƏHLÜKƏSİZLİK TƏDBİRLƏRİ ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="3" title="Təhlükəsizlik tədbirləri" icon={ShieldCheck} />
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <InfoCard icon={KeyRound} tone="green" title="Şifrələnmiş təsdiq kodları">
                <p>
                  QSL təsdiq kodları bazada yalnız SHA-256 hash şəklində saxlanılır; kodlar tək istifadəlikdir
                  və 72 saatdan sonra öz-özünə bağlanır.
                </p>
              </InfoCard>
              <InfoCard icon={Lock} tone="orange" title="RBAC giriş nəzarəti">
                <p>
                  Partnyor, işçi (staff) və Super Admin səlahiyyətləri rol əsaslı icazə sistemi (RBAC) ilə
                  ayrılır; sessiyalar httpOnly imzalı cookie-lərlə daşıyır.
                </p>
              </InfoCard>
              <InfoCard icon={Database} tone="green" title="Rate-limiting">
                <p>
                  Giriş cəhdləri rate-limiting ilə qorunur: 5 səhv cəhddən sonra e-poçt ünvanı 15 dəqiqəlik
                  bloklanır. Şifrələr güclü bir istiqamətli hash ilə saxlanılır.
                </p>
              </InfoCard>
            </div>
          </LegalCard>
        </Reveal>

        {/* ============ 4. PARTNYORUN HÜQUQLARI ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="4" title="Partnyorun məlumat hüquqları" icon={UserRound} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Hər partnyorun öz məlumatları üzrə aşağıdakı hüquqları vardır:
            </p>
            <BulletList
              items={[
                <>
                  <strong className="font-semibold text-slate-700">Yeniləmə hüququ</strong> — partnyor panelinin
                  «Profil & İşçilər» bölməsindən məlumatlarını (şəkillər, tutum, iş saatları, ünvan) istənilən
                  vaxt yeniləyə bilər; dəyişikliklər vitrinə real vaxtda keçir.
                </>,
                <>
                  <strong className="font-semibold text-slate-700">Silinmə tələbi hüququ</strong> — partnyor
                  hesabını bağlamaq və məlumatlarının silinməsini tələb etmək hüququna malikdir; tələb{" "}
                  <Link href="/faq#contact" className="font-semibold text-green-700 underline underline-offset-2">
                    əlaqə səhifəsi
                  </Link>{" "}
                  vasitəsilə rəsmi şəkildə qəbul olunur.
                </>,
                "Silinmə tələbi qeydə alındıqdan sonra məlumatlar 30 gün ərzində platformadan və ehtiyat nüsxələrdən çıxarılır; qanunla saxlanması tələb olunan maliyyə qeydləri arxivdə minimal formada qala bilər.",
                "Müraciəti rədd edilən şirkətlərin məlumatları rədd qərarının arxivində 90 gün saxlanılır və sonra silinir.",
              ]}
            />
          </LegalCard>
        </Reveal>

        <Reveal className="mt-10">
          <p className="text-center text-sm text-slate-500">
            Digər sənədlər:{" "}
            <Link href="/qaydalar" className="font-semibold text-green-700 underline underline-offset-2">
              İstifadə Şərtləri
            </Link>{" "}
            ·{" "}
            <Link href="/muqavile" className="font-semibold text-green-700 underline underline-offset-2">
              Partnyorluq və Abunəlik Şərtləri
            </Link>
          </p>
        </Reveal>
      </main>
    </PublicShell>
  );
}
