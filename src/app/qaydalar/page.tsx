import type { Metadata } from "next";
import Link from "next/link";
import {
  Ban,
  FileCheck2,
  FileText,
  KeyRound,
  ListChecks,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { BulletList, InfoCard, LegalCard, LegalHero, LegalSectionHeader } from "@/components/public/Legal";

export const metadata: Metadata = {
  title: "İstifadə Şərtləri və Platforma Qaydaları",
  description:
    "Qoshul B2B platformasının istifadə şərtləri: platformanın təyinatı, kodla təsdiqlənmə qaydası, partnyorun öhdəlikləri və qayda pozuntularında dayandırma (Suspend) mexanizmi.",
};

export default function QaydalarPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 lg:px-8">
        <LegalHero
          kicker="Hüquqi Baza"
          title="İstifadə Şərtləri və Platforma Qaydaları"
          intro="Bu sənəd Qoshul B2B veb platformasının təyinatını, kodla təsdiqlənmə qaydasını, partnyorun öhdəliklərini və qayda pozuntuları halında tətbiq olunan mexanizmləri müəyyən edir. Platformadan istifadə bu şərtlərlə razılaşma sayılır."
          updated="Son yenilənmə: Dekabr 2026"
        />

        {/* ============ 1. TƏYİNAT ============ */}
        <Reveal className="mt-12">
          <LegalCard>
            <LegalSectionHeader n="1" title="Platformanın təyinatı" icon={FileText} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Qoshul veb platforması <strong className="font-semibold text-slate-700">100% B2B</strong>{" "}
              idarəetmə mərkəzidir: burada adi istifadəçi (B2C) alışı yoxdur — platforma yalnız partnyor
              (məkan və tur şirkəti) idarəetməsi üçün nəzərdə tutulub.
            </p>
            <BulletList
              items={[
                "Vebsaytda səbət, bilet alma və ya rezervasiya əməliyyatı aparıla bilməz — bu funksiyalar yalnız Qoshul mobil tətbiqinə aiddir.",
                "Vitrin səhifələrindəki bütün məlumatlar (turlar, məkanlar, qiymətlər, boş yer sayı) yalnız oxunuş məqsədi daşıyır və partnyor tərəfindən real vaxtda yenilənir.",
                "Veb panel və mobil tətbiq eyni mərkəzli verilənlər bazasında işləyir — paneldə edilən hər dəyişiklik tətbiqdə dərhal əks olunur.",
                "Platformaya daxil olmaq üçün hər partnyor Qoshul komandasının daxili yoxlamasından keçməlidir.",
              ]}
            />
          </LegalCard>
        </Reveal>

        {/* ============ 2. MÜRACİƏT VƏ KODLA TƏSDİQ ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="2" title="Müraciət və kodla təsdiqlənmə qaydası" icon={KeyRound} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Müraciət formaları göndərildikdən sonra hər müraciət «Təsdiq gözləyir» statusuna düşür və Qoshul
              komandası tərəfindən yoxlanılır. Təsdiqlənən müraciət üzrə partnyora e-poçtla{" "}
              <strong className="font-semibold text-slate-700">QSL-XXXX-XX</strong> formatlı təsdiq kodu
              göndərilir.
            </p>
            <BulletList
              items={[
                <>
                  Təsdiq kodu <strong className="font-semibold text-slate-700">tək istifadəlikdir</strong> —
                  ilk girişdən sonra bağlanır və yenidən istifadə oluna bilməz.
                </>,
                <>
                  Kod <strong className="font-semibold text-slate-700">üçüncü şəxslərə ötürülə bilməz</strong>{" "}
                  — o, yalnız müraciətdə göstərilən e-poçt ünvanına bağlıdır.
                </>,
                "Kod 72 saat yararlıdır; vaxtı bitən kod üçün dəstək kanalları üzərindən yenisi tələb olunur.",
                "Kodlar verilənlər bazasında yalnız SHA-256 hash şəklində saxlanılır — düz mətn olaraq heç yerdə saxlanılmır.",
                "Bir e-poçt ünvanı üzrə 5 səhv ardıcıl cəhddən sonra 15 dəqiqəlik müvəqqəti blok (rate limiting) tətbiq olunur.",
              ]}
            />
          </LegalCard>
        </Reveal>

        {/* ============ 3. PARTNYORUN ÖHDƏLİKLƏRİ ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="3" title="Partnyorun öhdəlikləri" icon={ListChecks} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Platformada qeydiyyatdan keçən hər partnyor aşağıdakı öhdəlikləri qəbul edir:
            </p>
            <BulletList
              items={[
                <>
                  <strong className="font-semibold text-slate-700">Dəqiq qiymət</strong> — dərc olunan
                  qiymət məlumatı real olmalı, tətbiqdə göstərilən qiymətlə üst-üstə düşməlidir.
                </>,
                <>
                  <strong className="font-semibold text-slate-700">Real vaxtda yeniləmə</strong> — boş yer
                  (masa, oturacaq) sayı vaxtında və dəqiq yenilənməlidir; oflayn satılan yerlər dərhal
                  bağlanmalıdır.
                </>,
                <>
                  <strong className="font-semibold text-slate-700">Saxta elan qadağandır</strong> — mövcud
                  olmayan turlar, tədbirlər, şəkillər və ya tutum məlumatları dərc edilə bilməz.
                </>,
                "Təsdiq kodu və panel girişi məlumatları üçüncü şəxslərlə bölüşdürülməlidir.",
                "Partnyor profili məlumatları (ünvan, xəritə konumu, iş saatları, əlaqə) aktual saxlanmalıdır.",
              ]}
            />
          </LegalCard>
        </Reveal>

        {/* ============ 4. POZUNTU VƏ SUSPEND ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="4" title="Qayda pozuntusu halında hesabın dayandırılması (Suspend)" icon={ShieldAlert} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Yuxarıdakı öhdəliklər pozulduqda aşağıdakı addımlar tətbiq olunur:
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <InfoCard icon={FileCheck2} tone="green" title="1. Xəbərdarlıq">
                <p>
                  İlk ciddi pozuntuda partnyora bildiriş göndərilir və 5 iş günü müddətinə düzəliş imkanı
                  verilir.
                </p>
              </InfoCard>
              <InfoCard icon={Ban} tone="orange" title="2. Dayandırma (Suspend)">
                <p>
                  Pozuntu davam edərsə hesab dayandırılır: yeni elan yaratmaq və vitrində görünmək bloklanır,
                  yalnız Abunəlik və Profil bölmələri açıq qalır.
                </p>
              </InfoCard>
              <InfoCard icon={UserCheck} tone="green" title="3. Aktivləşdirmə">
                <p>
                  Pozuntu aradan qaldırıldıqdan sonra hesab Super Admin qərarı ilə yenidən aktivləşdirilir.
                </p>
              </InfoCard>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-slate-500">
              Qəsdən saxta məlumat, kodun ötürülməsi və ya təkrarlanan ciddi pozuntular birbaşa Suspend ilə
              nəticələnə bilər. İş birliyi pozduqda (ödəniş öhdəliyi, şəffaflıq) dayandırma{" "}
              <Link href="/muqavile" className="font-semibold text-green-700 underline underline-offset-2">
                müqavilə şərtlərinə
              </Link>{" "}
              əsasən tətbiq olunur.
            </p>
          </LegalCard>
        </Reveal>

        {/* ============ 5. ÜMUMİ MÜDDƏALAR ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="5" title="Ümumi müddəalar" icon={FileText} />
            <BulletList
              items={[
                "Bu qaydalar platformanın inkişafı ilə yenilənə bilər — hər yeni versiya bu səhifədə dərc olunur və dəyişiklik partnyorlara panel üzərindən bildirilir.",
                "Platforma texniki xidmət fasilələri barədə əvvəlcədən məlumat verir; planlı fasilələr mümkün qədər gecə saatlarına planlaşdırılır.",
                "Bu sənədlə əlaqədar suallar üçün rəsmi kanal əlaqə səhifəsidir.",
              ]}
            />
          </LegalCard>
        </Reveal>

        <Reveal className="mt-10">
          <p className="text-center text-sm text-slate-500">
            Digər sənədlər:{" "}
            <Link href="/mexfilik" className="font-semibold text-green-700 underline underline-offset-2">
              Məxfilik Siyasəti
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
