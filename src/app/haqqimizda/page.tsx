import type { Metadata } from "next";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Building2,
  Code2,
  Cpu,
  Eye,
  Landmark,
  LayoutDashboard,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { QOSUL_TEAM, TeamMemberCard } from "@/components/public/Team";

export const metadata: Metadata = {
  title: "Haqqımızda",
  description:
    "Qoşul — yerli məkanlar, tədbirlər və turizm şirkətləri üçün vahid B2B idarəetmə mərkəzi. Missiyamız, dəyərlərimiz, rəqəmsal ekosistemimiz və komandamız.",
};

export default function HaqqimizdaPage() {
  // B) Missiyamız və Dəyərlərimiz — 3 şüşə kart
  const values: { icon: LucideIcon; title: string; text: string; tone: "green" | "orange" }[] = [
    {
      icon: Eye,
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
      icon: BadgeCheck,
      title: "Yalnız keyfiyyətli partnyorlarla iş",
      text: "Hər müraciət Qoşul komandası tərəfindən yoxlanır. Platformaya yalnız təsdiq kodu (QSL-XXXX-XX) alan, daxili yoxlamadan keçən məkan və tur şirkətləri daxil olur — kodla təsdiq süzgəci.",
      tone: "green",
    },
  ];

  // C) Platformanın Rəqəmsal Ekosistemi — 3 qısa kart
  const ecosystem: { icon: LucideIcon; title: string; badge: string; text: string }[] = [
    {
      icon: Smartphone,
      title: "Mobil tətbiq",
      badge: "B2C",
      text: "İstifadəçilər turlara və tədbirlərə qoşulur, oturacaq və masa rezerv edir, ödənişi tətbiq üzərindən tamamlayır.",
    },
    {
      icon: LayoutDashboard,
      title: "Partnyor Veb Paneli",
      badge: "B2B",
      text: "Məkan və tur şirkətləri üçün idarəetmə mərkəzi: turlar, avtobus oturacaq xəritələri, masalar, rezervasiyalar və QR check-in.",
    },
    {
      icon: ShieldCheck,
      title: "Super Admin Nəzarəti",
      badge: "Nəzarət",
      text: "Müraciətlərin yoxlanması, təsdiq kodlarının verilməsi, paket idarəetməsi və platforma intizamı bir nöqtədən icra olunur.",
    },
  ];

  // D) Komandamız — rəsmi 3 üzv, ikonlar rola uyğun
  const teamIcons: LucideIcon[] = [Landmark, Code2, Cpu];

  return (
    <PublicShell>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* ============ A) BİZ KİMİK? ============ */}
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Haqqımızda</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Biz kimik?
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-500">
              <strong className="font-semibold text-slate-700">Qoşul</strong> — yerli tədbirlər, məkanlar
              (restoran, kafe, lounge) və turizm şirkətləri üçün vahid{" "}
              <strong className="font-semibold text-green-700">B2B idarəetmə mərkəzi</strong>dir. Mobil tətbiq
              (B2C) ilə partnyor veb paneli (B2B) bir mərkəzli bazada işləyir: partnyor öz turlarını,
              avtobus oturacaqlarını, masa və zonalarını paneldən idarə edir, minlərlə istifadəçi isə Qoşul
              tətbiqi üzərindən bu elanlara birbaşa qoşulur.
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-8" delay={60}>
          <div className="glass grid gap-6 overflow-hidden rounded-[2rem] p-8 md:grid-cols-3">
            {[
              { v: "B2B + B2C", t: "Vahid baza — veb panel və mobil tətbiq eyni mənbədən oxuyur" },
              { v: "Real vaxt", t: "Boş yer və oturacaq yeniləmələri saniyələr içində tətbiqə çatır" },
              { v: "Kodla giriş", t: "Hər partnyor QSL təsdiq kodu ilə daxili yoxlamadan keçir" },
            ].map((s) => (
              <div key={s.v} className="text-center md:px-4">
                <p className="font-display text-xl font-extrabold tracking-tight text-slate-900">{s.v}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{s.t}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* ============ B) MİSSİYAMIZ VƏ DƏYƏRLƏRİMİZ ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Dəyərlərimiz</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Missiyamız və Dəyərlərimiz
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
                  <span
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${
                      v.tone === "green"
                        ? "bg-green-500/10 text-green-700 ring-green-500/25"
                        : "bg-orange-500/10 text-orange-600 ring-orange-500/25"
                    }`}
                  >
                    <v.icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{v.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500">{v.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ============ C) RƏQƏMSAL EKOSİSTEM ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-600">Ekosistem</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Platformanın Rəqəmsal Ekosistemi
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                Üzvlər: istifadəçi, partnyor və nəzarətçi — hamısı vahid sistemdə.
              </p>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {ecosystem.map((e, i) => (
              <Reveal key={e.title} delay={i * 90}>
                <div className="glass-hover glass h-full rounded-[1.75rem] p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                      <e.icon size={22} aria-hidden />
                    </span>
                    <span className="rounded-full bg-orange-500/10 px-3 py-1 text-[11px] font-bold text-orange-600 ring-1 ring-orange-500/25">
                      {e.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{e.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500">{e.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ============ D) KOMANDAMIZ — yalnız rəsmi 3 üzv ============ */}
        <section className="mt-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Komandamız</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Qoşul komandası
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
              Qeyd: bu bölmədə yalnız Qoşul platformasının rəsmi komandası təqdim olunur — partnyor məkanların
              və tur şirkətlərinin komandaları ayrıca öz profillərində yer alır.
            </p>
          </Reveal>
        </section>

        {/* ============ KEÇİDLƏR ============ */}
        <Reveal className="mt-16">
          <div className="glass mb-4 flex flex-col items-center justify-between gap-6 rounded-[2rem] p-8 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                <Building2 size={22} aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Biznesinizi Qoşula gətirin</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  Partnyorluq üçün müraciət edin və ya sualınız varsa bizimlə əlaqə saxlayın.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/qeydiyyat" className="btn-liquid sheen relative rounded-full px-6 py-3 text-sm font-semibold text-white">
                Partnyor ol
              </Link>
              <Link href="/elaqe" className="btn-glass rounded-full px-6 py-3 text-sm font-semibold text-slate-700">
                Əlaqə
              </Link>
            </div>
          </div>
        </Reveal>
      </main>
    </PublicShell>
  );
}
