import type { Metadata } from "next";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Cpu,
  HeartHandshake,
  Landmark,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { QOSUL_TEAM, TeamMemberCard } from "@/components/public/Team";

export const metadata: Metadata = {
  title: "Haqqımızda — Qoshul",
  description:
    "Qoshul — insanları real həyatda bir araya gətirən, tədbir və səyahətləri asanlaşdıran, bizneslərin boş yerlərini canlı doldurmasına kömək edən B2B + B2C platforması.",
};

const values: { icon: LucideIcon; title: string; text: string; tone: "green" | "orange" }[] = [
  {
    icon: BadgeCheck,
    title: "Şəffaflıq",
    text: "Qiymətlər, qaydalar və hesablama prinsipləri açıqdır. Partnyor hansı xidmət üçün nə ödədiyini və yönləndirilən müştəri üzrə qəpik hesablamasını dəqiq görür — gizli komissiya yoxdur.",
    tone: "green",
  },
  {
    icon: Zap,
    title: "Real vaxt texnologiyası",
    text: "Boş masa və oturacaq məlumatı real vaxtda axır: veb panel ilə mobil tətbiq eyni mərkəzli bazadan oxuyur. Vebdə etdiyiniz dəyişiklik 1 saniyədən az müddətdə tətbiqdə görünür.",
    tone: "orange",
  },
  {
    icon: ShieldCheck,
    title: "Yalnız keyfiyyətli partnyorlarla iş",
    text: "Hər müraciət Qoshul komandası tərəfindən yoxlanır. Platformaya yalnız təsdiq kodu (QSL-XXXX-XX) alan, daxili yoxlamadan keçən məkan və tur şirkətləri daxil olur — kodla təsdiq süzgəci.",
    tone: "green",
  },
];

const journey: { icon: LucideIcon; step: string; title: string; text: string; tone: "green" | "orange" }[] = [
  {
    icon: Smartphone,
    step: "01",
    title: "Mobil tətbiq (B2C)",
    text: "İstifadəçi Qoshul tətbiqində turlara, tədbirlərə və qruplara qoşulur, oturacaq və masa rezerv edir, ödənişi tətbiq üzərindən tamamlayır.",
    tone: "green",
  },
  {
    icon: LayoutDashboard,
    step: "02",
    title: "B2B Veb Panel",
    text: "Məkan və tur şirkəti paneldən tur, avtobus oturacağı, masa və kampaniya yaradır; boş yerləri real vaxtda yayımlayır.",
    tone: "orange",
  },
  {
    icon: QrCode,
    step: "03",
    title: "Canlı QR təsdiqi",
    text: "Müştəri girişdə partnyorun sabit QR kodunu oxuyur, gəlişi təsdiqləyir — «QR ilə gəldi» siyahısı paneldə real vaxtda görünür.",
    tone: "green",
  },
];

const teamIcons: LucideIcon[] = [Landmark, Code2, Cpu];

export default function HaqqimizdaPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* ============ A) HERO ============ */}
        <Reveal>
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Haqqımızda</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              İnsanları real həyatda bir araya gətiririk
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-500">
              <strong className="font-semibold text-slate-800">Qoshul</strong> — həm istifadəçilər, həm də bizneslər
              üçün vahid platformadır: mobil tətbiqdə spontan tədbirlərə və təhlükəsiz qrup turlarına qoşul,
              veb paneldə isə boş oturacaq və masaları canlı doldur.
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-8" delay={60}>
          <div className="glass grid gap-6 overflow-hidden rounded-[2rem] p-8 md:grid-cols-3">
            {[
              { v: "B2B + B2C", t: "Biznes paneli və mobil tətbiq eyni mərkəzli bazada işləyir" },
              { v: "Real vaxt", t: "Boş yer, oturacaq və gəliş məlumatı saniyələr içində yenilənir" },
              { v: "Şəffaf model", t: "Qiymətlər, limitlər və qəpik hesablaması açıq görünür" },
            ].map((s) => (
              <div key={s.v} className="text-center md:px-4">
                <p className="font-display text-xl font-extrabold tracking-tight text-slate-900">{s.v}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{s.t}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* ============ B) FƏLSƏFƏ ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-600">Fəlsəfəmiz</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Real həyat üçün körpü
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-500">
                Biz onlayn layihə deyil, küçədə, məkanda və yolda baş verən real görüşlər üçün alət qururuq.
                Qoshulun fəlsəfəsi üç sadə ideya üzərində qurulub.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Reveal delay={40}>
              <div className="glass-hover glass h-full rounded-[1.75rem] p-7">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                  <Users size={22} aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">İnsanları bir araya gətirmək</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                  Şəhərdə bitən tədbir, həftəsonu qrup turu və ya yeni dostluq — Qoshul istifadəçini tək buraxmır.
                  Eyni maraq daşıyan insanları eyni məkana və eyni vaxta gətirir.
                </p>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="glass-hover glass h-full rounded-[1.75rem] p-7">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                  <HeartHandshake size={22} aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">Spontanlığı asanlaşdırmaq</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                  Uzun planlaşdırma, onlarla mesaj və qaşık dəftəri yoxdur. Bir tətbiqdə yerinizi görün, rezerv edin
                  və qoşulun — qalanını Qoshul həll edir.
                </p>
              </div>
            </Reveal>
            <Reveal delay={140}>
              <div className="glass-hover glass h-full rounded-[1.75rem] p-7">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                  <Building2 size={22} aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">Ədalətli körpü qurmaq</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                  Məkanın boş masası, avtobusun boş oturacağı bir gəlirdir. Qoshul bu boşluğu real müştəri ilə
                  buluşdurur və hesablamasını şəffaf saxlayır.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============ C) İKİ TƏRƏF ÜÇÜN DƏYƏR ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">İki tərəf</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Hər iki tərəf üçün real dəyər
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                Qoshul bir tərəfi digərinin hesabına qidalandırmır — istifadəçi və biznes eyni mərkəzli bazada
                bir-birini tamamlayır.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {/* B2C blok */}
            <Reveal delay={60}>
              <article className="glass-strong group relative h-full overflow-hidden rounded-[2rem] p-8 sm:p-10">
                <div aria-hidden className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-green-400/20 blur-3xl transition group-hover:bg-green-400/30" />
                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                      <Users size={22} aria-hidden />
                    </span>
                    <span className="rounded-full bg-green-100 px-3 py-1 text-[11px] font-bold text-green-800">İstifadəçilər üçün</span>
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-slate-900">
                    Yeni dostluqlar, canlı tədbirlər
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                    Qoshul tətbiqi şəhərdəki real həyatı sizin üçün açır — tək oturacaqdan qrupa qədər.
                  </p>
                  <ul className="mt-6 space-y-3.5">
                    {[
                      "Yeni dostluqlar və eyni maraqlı insanlarla tanışlıq",
                      "Canlı tədbirlər, konsertlər və spontan görüşlər",
                      "Təhlükəsiz, təsdiqlənmiş qrup turları",
                      "Tək tətbiqdə rezervasiya və ödəniş",
                      "Girişdə QR oxutmaqla sürətli gəliş təsdiqi",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-600">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-700 px-4 py-2 text-xs font-bold text-white">
                      <Smartphone size={13} aria-hidden /> Qoshul mobil tətbiqi (B2C)
                    </span>
                    <span className="text-xs font-medium text-slate-400">Rezervasiya və ödəniş yalnız tətbiqdə</span>
                  </div>
                </div>
              </article>
            </Reveal>

            {/* B2B blok */}
            <Reveal delay={120}>
              <article className="glass-strong group relative h-full overflow-hidden rounded-[2rem] p-8 sm:p-10">
                <div aria-hidden className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-400/20 blur-3xl transition group-hover:bg-orange-400/30" />
                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                      <Briefcase size={22} aria-hidden />
                    </span>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-[11px] font-bold text-orange-700">Bizneslər üçün</span>
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-slate-900">
                    Boş yerləri canlı doldurun
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                    Panel və tətbiq eyni bazadan oxuyur — siz yerləri idarə edirsiniz, müştəri real vaxtda görür.
                  </p>
                  <ul className="mt-6 space-y-3.5">
                    {[
                      "Avtobus oturacağı və masa idarəetməsi bir paneldə",
                      "Boş yerlərin real vaxtda yayımı",
                      "Hər avtobus üçün marşrut xətti və doluluq xülasəsi",
                      "Nəticəyə əsaslanan, şəffaf qəpik hesablaması",
                      "3 işçi hesabına qədər komanda idarəetməsi",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-600">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-orange-500" aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white">
                      <LayoutDashboard size={13} aria-hidden /> Qoshul B2B Veb Panel
                    </span>
                    <Link href="/qeydiyyat" className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline">
                      Partnyor ol <ArrowRight size={13} aria-hidden />
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </section>

        {/* ============ D) BİZİM YOLUMUZ / EKOSİSTEM ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-600">Ekosistem</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Bizim yolumuz — üç adda
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                Mobil tətbiq, B2B veb panel və canlı QR təsdiqi bir-birinə bağlı işləyir.
              </p>
            </div>
          </Reveal>

          <div className="relative mt-10">
            <div aria-hidden className="absolute left-1/2 top-10 hidden h-[calc(100%-5rem)] w-px -translate-x-1/2 border-l-2 border-dashed border-green-500/25 lg:block" />
            <div className="grid gap-6 lg:grid-cols-3">
              {journey.map((j, i) => (
                <Reveal key={j.step} delay={i * 100}>
                  <div className="glass-hover glass relative h-full rounded-[1.75rem] p-7">
                    <div className="flex items-center gap-3">
                      <span className="font-display text-3xl font-extrabold tracking-tight text-green-600/30">{j.step}</span>
                      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${
                        j.tone === "green" ? "bg-green-500/10 text-green-700 ring-green-500/25" : "bg-orange-500/10 text-orange-600 ring-orange-500/25"
                      }`}>
                        <j.icon size={20} aria-hidden />
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{j.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{j.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ============ E) DƏYƏRLƏR ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Dəyərlərimiz</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
               Missiyamız və dəyərlərimiz
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                Yerli biznesin boş yerlərini real vaxt texnologiyası ilə doldurmaq — şəffaf, təhlükəsiz və
                yalnız keyfiyyətli partnyorlarla.
              </p>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 90}>
                <div className="glass-hover glass h-full rounded-[1.75rem] p-7">
                  <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${
                    v.tone === "green" ? "bg-green-500/10 text-green-700 ring-green-500/25" : "bg-orange-500/10 text-orange-600 ring-orange-500/25"
                  }`}>
                    <v.icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{v.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500">{v.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ============ F) KOMANDAMIZ ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Komandamız</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Qoshul komandası
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                Platformanı quran və hər gün inkişaf etdirən rəsmi komanda.
              </p>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {QOSUL_TEAM.map((m, i) => (
              <Reveal key={m.name} delay={i * 90}>
                <TeamMemberCard member={m} icon={teamIcons[i]} />
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-slate-400">
              Qeyd: bu bölmədə yalnız Qoshul platformasının rəsmi komandası təqdim olunur — partnyor məkanların
              və tur şirkətlərinin komandaları ayrıca öz profillərində yer alır.
            </p>
          </Reveal>
        </section>

        {/* ============ G) CTA ============ */}
        <Reveal className="mt-16">
          <div className="glass mb-4 flex flex-col items-center justify-between gap-6 rounded-[2rem] p-8 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                <Sparkles size={22} aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Qoshul ilə real həyat</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  Biznesiniz üçün partnyorluq, istifadəçilər üçün isə tətbiq üzərindən qoşulma — hər ikisi eyni mərkəzdən idarə olunur.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/qeydiyyat" className="btn-liquid sheen relative rounded-full px-6 py-3 text-sm font-semibold text-white">
                Partnyor ol
              </Link>
              <Link href="/faq#contact" className="btn-glass rounded-full px-6 py-3 text-sm font-semibold text-slate-700">
                Əlaqə
              </Link>
            </div>
          </div>
        </Reveal>
      </main>
    </PublicShell>
  );
}
