import type { LucideIcon } from "lucide-react";
import { Reveal } from "./Reveal";

// Hüquqi səhifələrin ortaq blokları — Liquid Glass üslubda.
// QƏTİ QAYDA: lorem ipsum / "tezliklə" kimi placeholder-lər YOXDUR —
// bütün mətnlər real, tam hüquqi kontentlə verilir.

/** Səhifə başlığı. */
export function LegalHero({
  kicker,
  title,
  intro,
  updated,
}: {
  kicker: string;
  title: string;
  intro: string;
  updated?: string;
}) {
  return (
    <Reveal>
      <div className="mx-auto mt-6 max-w-3xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">{kicker}</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          {title}
        </h1>
        <p className="mt-5 text-base leading-relaxed text-slate-500">{intro}</p>
        {updated && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-xs font-medium text-slate-500 ring-1 ring-white/70">
            {updated}
          </p>
        )}
      </div>
    </Reveal>
  );
}

/** Nömrələnmiş bölmə başlığı. */
export function LegalSectionHeader({
  n,
  title,
  icon: Icon,
}: {
  n: string;
  title: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex items-center gap-3.5">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
        <Icon size={20} aria-hidden />
      </span>
      <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900">
        <span className="mr-2 text-green-700">{n}.</span>
        {title}
      </h2>
    </div>
  );
}

/** Şüşə bölmə kartı. */
export function LegalCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`glass rounded-[1.75rem] p-7 ${className}`}>{children}</div>;
}

/** Vurğu kartı — ikonlu qısa blok (tone: green / orange). */
export function InfoCard({
  icon: Icon,
  tone = "green",
  title,
  children,
}: {
  icon: LucideIcon;
  tone?: "green" | "orange";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-hover glass h-full rounded-[1.75rem] p-6">
      <span
        className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${
          tone === "green"
            ? "bg-green-500/10 text-green-700 ring-green-500/25"
            : "bg-orange-500/10 text-orange-600 ring-orange-500/25"
        }`}
      >
        <Icon size={20} aria-hidden />
      </span>
      <h3 className="mt-3.5 font-display text-base font-bold text-slate-900">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-slate-500">{children}</div>
    </div>
  );
}

/** Nöqtəli siyahı. */
export function BulletList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-500">
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-green-600" aria-hidden />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}
