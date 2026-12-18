"use client";

// Arxa plan fotoşəkli + yumşaq qaraltma qatı + yüngül parallax.
// Bütün "glass realism" bölmələrinin ortaq fon komponenti.
import type { ReactNode } from "react";
import { Parallax } from "./Parallax";

export function PhotoBackdrop({
  src,
  alt = "",
  speed = 0.07,
  children,
  overlay = "medium",
  className = "",
  id,
}: {
  src: string;
  alt?: string;
  speed?: number;
  children: ReactNode;
  overlay?: "soft" | "medium" | "deep";
  className?: string;
  id?: string;
}) {
  const overlays = {
    // çox yumşaq qaraltma — işıq ləkəli axşam şəkilləri üçün
    soft: "bg-gradient-to-b from-slate-950/45 via-slate-950/25 to-slate-950/55",
    medium: "bg-gradient-to-b from-slate-950/55 via-slate-950/35 to-slate-950/60",
    deep: "bg-gradient-to-b from-slate-950/65 via-slate-950/45 to-slate-950/70",
  } as const;

  return (
    <section id={id} className={`relative overflow-hidden ${className}`}>
      {/* Parallax foto fon — kənarları örtmək üçün bir az böyük */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <Parallax speed={speed} className="absolute inset-x-0 -top-[10%] h-[120%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-full w-full object-cover" loading="eager" />
        </Parallax>
        {/* Yumşaq qaraltma qatı */}
        <div className={`absolute inset-0 ${overlays[overlay]}`} />
        {/* Şüşə dərinliyi üçün incə işıq ləkəsi */}
        <div
          className="absolute -left-24 top-0 h-96 w-96 rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle at center, rgba(34,197,94,0.35), transparent 70%)" }}
        />
      </div>
      <div className="relative z-10">{children}</div>
    </section>
  );
}
