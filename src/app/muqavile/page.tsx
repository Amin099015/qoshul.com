import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarCheck,
  Coins,
  Handshake,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Smartphone,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { BulletList, InfoCard, LegalCard, LegalHero, LegalSectionHeader } from "@/components/public/Legal";

export const metadata: Metadata = {
  title: "Partnyorluq və Abunəlik Şərtləri (B2B)",
  description:
    "Qoşul B2B partnyorluq şərtləri: məkanlar və tur şirkətləri üçün tarif modelləri, yönləndirilən müştəri üzrə qəpik hesablaması, ödəniş, yenilənmə, ləğv və gecikmə halları.",
};

const VENUE_TIERS = [
  {
    name: "Standart",
    monthly: "0 AZN",
    perLead: "20 qəpik",
    detail: "Bilməcli başlanğıc: platformada sadə görünüş, şəkil qalereyası daxil deyil.",
    accent: false,
  },
  {
    name: "Plus",
    monthly: "50 AZN",
    perLead: "30 qəpik",
    detail: "Şəkil qalereyası və məkan haqqında geniş təsvir açılır.",
    accent: false,
  },
  {
    name: "Pro",
    monthly: "100 AZN",
    perLead: "50 qəpik",
    detail: "VIP prioritet görünüş, öz tədbir elanları, genişləndirilmiş qalereya və AI xidmətləri.",
    accent: true,
  },
];

const TOUR_TIERS = [
  {
    name: "Standart",
    monthly: "50 AZN",
    perLead: "50 qəpik",
    detail: "Turlar, avtobuslar və elan yerləşdirmə — önə çıxarma (boost) daxil deyil.",
    accent: false,
  },
  {
    name: "Pro",
    monthly: "100 AZN",
    perLead: "50 qəpik",
    detail: "Platformada prioritet önə çıxarma (boost) və AI xidmətləri açılır.",
    accent: true,
  },
];

function TierCards({ tiers, title, icon: Icon }: { tiers: typeof VENUE_TIERS; title: string; icon: typeof Coins }) {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-3">
      {tiers.map((t) => (
        <div
          key={t.name}
          className={`glass-hover animate-fade-up relative flex h-full flex-col rounded-[1.5rem] p-6 ${
            t.accent
              ? "border-orange-200/80 bg-gradient-to-b from-orange-50/90 to-white/60 ring-1 ring-orange-200/60"
              : "glass"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
              <Icon size={17} aria-hidden />
            </span>
            {t.accent && (
              <span className="rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-md shadow-orange-500/30">
                {title === "Məkanlar üçün tarif modeli" ? "VIP" : "Önə çıxan"}
              </span>
            )}
          </div>
          <h4 className="mt-3 font-display text-base font-extrabold text-slate-900">{t.name}</h4>
          <p className="mt-1.5">
            <span className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
              {t.monthly}
            </span>
            <span className="text-xs font-medium text-slate-400"> / ay</span>
          </p>
          <p className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-[11px] font-bold text-green-700 ring-1 ring-green-500/20">
            + {t.perLead} / yönləndirilən müştəri
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">{t.detail}</p>
        </div>
      ))}
    </div>
  );
}

export default function MuqavilePage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:px-8">
        <LegalHero
          kicker="Hüquqi Baza"
          title="Partnyorluq və Abunəlik Şərtləri"
          intro="Bu sənəd Qoşul platforması ilə partnyor (məkan və tur şirkəti) arasındakı B2B əməkdaşlıq şərtlərini — tarif modelini, yönləndirilən müştəri hesablamasını, ödəniş, yenilənmə, ləğv və gecikmə hallarını müəyyən edir."
          updated="Son yenilənmə: Dekabr 2026"
        />

        {/* ============ 1. ÜMUMİ ============ */}
        <Reveal className="mt-12">
          <LegalCard>
            <LegalSectionHeader n="1" title="Ümumi müddəalar" icon={Handshake} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Partnyorluq münasibəti Qoşul veb panelinə (B2B) daxil olmaqla başlayır. Abunəlik modeli iki
              komponentdən ibarətdir: <strong className="font-semibold text-slate-700">aylıq abunə</strong>{" "}
              və{" "}
              <strong className="font-semibold text-slate-700">yönləndirilən müştəri başına qəpik</strong>{" "}
              ödənişi. Bu sənəddəki tariflər partnyorun cari paketinə uyğun tətbiq olunur və{" "}
              <Link href="/qiymetler" className="font-semibold text-green-700 underline underline-offset-2">
                Qiymətlər səhifəsində
              </Link>{" "}
              ictimai şəkildə göstərilir.
            </p>
          </LegalCard>
        </Reveal>

        {/* ============ 2. MƏKANLAR ÜÇÜN TARİF ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="2" title="Məkanlar üçün tarif modeli" icon={Coins} />
            <TierCards tiers={VENUE_TIERS} title="Məkanlar üçün tarif modeli" icon={Coins} />
          </LegalCard>
        </Reveal>

        {/* ============ 3. TUR ŞİRKƏTLƏRİ ÜÇÜN TARİF ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="3" title="Tur şirkətləri üçün tarif modeli" icon={Coins} />
            <TierCards tiers={TOUR_TIERS} title="Tur şirkətləri üçün tarif modeli" icon={Coins} />
          </LegalCard>
        </Reveal>

        {/* ============ 4. QƏPİK HESABLAMA QAYDASI ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="4" title="Yönləndirilən müştəri hesablama qaydası" icon={Smartphone} />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Yönləndirilən müştəri — Qoşul mobil tətbiqi üzərindən partnyorun elanına/turuna qoşulub
              rezervasiyanı tətbiq daxilində tamamlayan istifadəçidir. Hesablama qaydası:
            </p>
            <BulletList
              items={[
                <>
                  Hesablamaya <strong className="font-semibold text-slate-700">yalnız Qoşul tətbiqi üzərindən
                  təsdiqlənmiş real yönləndirmələr</strong> daxildir — sistemdə hər rezervasiyanın mənbəyi
                  (Qoşul App) avtomatik qeyd olunur.
                </>,
                "Partnyorun öz qonaqları, oflayn satışları və tətbiqdən gəlməyən ziyarətçilər üçün qəpik ödənişi tətbiq olunmur.",
                "Müştəri rezervasiyanı tətbiq daxilində ləğv edərsə, həmin yönləndirmə aylıq hesablamaya daxil edilmir.",
                "Qəpik məbləği partnyorun cari paketinə uyğun tətbiq olunur; paket dəyişdikdə yeni dərhal yeni məbləğlə hesablanır.",
                "Aylıq hesab-faktura növbəti ayın əvvəlində partnyorun panelindəki «Abunəlik və Ödənişlər» bölməsində göstərilir.",
              ]}
            />
          </LegalCard>
        </Reveal>

        {/* ============ 5. ÖDƏNİŞ / YENİLƏNMƏ / LƏĞV ============ */}
        <Reveal className="mt-8">
          <LegalCard>
            <LegalSectionHeader n="5" title="Ödəniş, paketin yenilənməsi, ləğvi və gecikmə halları" icon={Receipt} />
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <InfoCard icon={CalendarCheck} tone="green" title="Ödəniş və yenilənmə">
                <p>
                  Abunəlik aylıqdir, hər ayın eyni günü avtomatik yenilənir və partnyor panelindən ödənilir.
                  Yeniləmədən 7 gün əvvəl xatırlatma göstərilir.
                </p>
              </InfoCard>
              <InfoCard icon={RefreshCw} tone="orange" title="Paket dəyişikliyi">
                <p>
                  Paket yüksəltmə (məs. Standart → Plus) dərhal aktivləşir; cari ayın qalıq dəyəri yeni
                  paketə hesablanır. Aşağı düşmə növbəti yeniləmə dövründə qüvvəyə minir.
                </p>
              </InfoCard>
              <InfoCard icon={ShieldAlert} tone="orange" title="Ləğv və gecikmə">
                <p>
                  Abunəliyi istənilən vaxt panelinizdən ləğv edə bilərsiniz — xidmət cari ayın sonuna qədər
                  açıq qalır. Ödəniş 5 iş günü gecikərsə hesab «Ödəniş gözləyir» statusuna düşür, daha sonra
                  dayandırılır.
                </p>
              </InfoCard>
            </div>
            <BulletList
              items={[
                "Vebsayt üzərindən ödəniş qəbul olunur — App Store / Google Play komissiyaları (15–30%) tətbiq olunmur.",
                "Suspend edilmiş hesabda yalnız Abunəlik və Profil bölmələri açıq qalır; borc ödənildikdə hesab tam aktivləşir.",
                <>
                  Ödəniş xətası və ya anlaşmazlığı olduqda{" "}
                  <Link href="/faq#contact" className="font-semibold text-green-700 underline underline-offset-2">
                    əlaqə kanallarından
                  </Link>{" "}
                  müraciət edin — dəstək komandası 1 iş günü ərzində cavab verir.
                </>,
                "Pro paketə keçid zamanı AI Analiz, AI Tövsiyələr və digər AI xidmətləri dərhal açılır.",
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
            <Link href="/mexfilik" className="font-semibold text-green-700 underline underline-offset-2">
              Məxfilik Siyasəti
            </Link>
          </p>
        </Reveal>
      </main>
    </PublicShell>
  );
}
