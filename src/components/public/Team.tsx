import { BadgeCheck, type LucideIcon } from "lucide-react";

// "Komandamız" — YALNIZ Qoshul-un rəsmi 3 üzvü.
// QƏTİ QAYDA: burada partnyor məkanların və ya tur şirkətlərinin komandaları
// göstərilMİR — yalnız platformanın öz komandası.
export interface TeamMember {
  initials: string;
  name: string;
  role: string;
  roleTone: "green" | "orange";
  description: string;
}

export const QOSUL_TEAM: TeamMember[] = [
  {
    initials: "AN",
    name: "Amin Nuriyev",
    role: "Biznesin İnkişafı Meneceri / CFO",
    roleTone: "orange",
    description:
      "Qoshulun biznes modelinin, B2B partnyorluq strategiyasının, qiymət və maliyyə planlamasının idarə edilməsinə cavabdehdir. Platformanın tur şirkətləri və məkanlarla əməkdaşlıq xəttini qurur.",
  },
  {
    initials: "MA",
    name: "Muhəmməd Abdullayev",
    role: "Full-Stack Developer",
    roleTone: "green",
    description:
      "Qoshulun frontend və backend hissələrinin qurulması, interfeys axıcılığı, API inteqrasiyaları və real vaxt məlumat axınının texniki icrasına cavabdehdir.",
  },
  {
    initials: "ƏN",
    name: "Ədalət Nəzirli",
    role: "CTO",
    roleTone: "orange",
    description:
      "Platformanın ümumi texniki arxitekturası, təhlükəsizlik standartları, verilənlər bazasının dayanıqlılığı və mobil tətbiqlə veb panelin vahid sistem kimi işləməsinə rəhbərlik edir.",
  },
];

/** Şüşə effektli dairəvi baş hərf avatarı (foto yoxdursa fallback). */
function InitialsAvatar({ initials, tone }: { initials: string; tone: "green" | "orange" }) {
  return (
    <span
      className={`glass-strong relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full ring-1 ${
        tone === "green" ? "ring-green-500/30" : "ring-orange-500/30"
      }`}
    >
      <span
        className={`font-display text-lg font-extrabold tracking-tight ${
          tone === "green" ? "text-green-700" : "text-orange-600"
        }`}
      >
        {initials}
      </span>
      <span aria-hidden className="absolute inset-x-3 top-2 h-2 rounded-full bg-white/50 blur-[3px]" />
    </span>
  );
}

/** Bir komanda üzvünün şüşə kartı. */
export function TeamMemberCard({ member, icon: Icon }: { member: TeamMember; icon: LucideIcon }) {
  return (
    <div className="glass-hover sheen glass relative h-full overflow-hidden rounded-[1.75rem] p-7 text-left">
      <div className="flex items-center gap-4">
        <InitialsAvatar initials={member.initials} tone={member.roleTone} />
        <div className="min-w-0">
          <h3 className="font-display text-lg font-extrabold tracking-tight text-slate-900">{member.name}</h3>
          <span
            className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ring-1 ${
              member.roleTone === "green"
                ? "bg-green-500/10 text-green-700 ring-green-500/25"
                : "bg-orange-500/10 text-orange-600 ring-orange-500/25"
            }`}
          >
            <Icon size={13} aria-hidden />
            {member.role}
          </span>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-slate-500">{member.description}</p>
    </div>
  );
}

/** Boş vəziyyət üçün ehtiyat ixrac (başqa səhifələrdə istifadə oluna bilər). */
export function VerifiedChip({ label = "Təsdiqlənib" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[11px] font-bold text-green-700 ring-1 ring-green-500/25">
      <BadgeCheck size={11} aria-hidden />
      {label}
    </span>
  );
}
