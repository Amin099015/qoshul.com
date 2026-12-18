// Ambient mesh fon — təmiz ağ-yaşıl üzərində çox zərif, nəfəs alan
// yaşıl (#15803D) və narıncı (#F97316) işıq ləkələri. Yavaş drift animasiyası.
export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Əsas fon — təmiz, işıq */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#FBFDFC_0%,#F4F8F5_55%,#F7F8F6_100%)]" />
      {/* Mesh işıq ləkələri — yaşıl və narıncı, çox zərif */}
      <div
        className="mesh-blob-1 absolute -top-40 -left-40 h-[42rem] w-[42rem] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(circle at center, rgba(21,128,61,0.16) 0%, rgba(21,128,61,0.05) 45%, transparent 70%)" }}
      />
      <div
        className="mesh-blob-2 absolute top-1/4 -right-52 h-[38rem] w-[38rem] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(circle at center, rgba(249,115,22,0.12) 0%, rgba(249,115,22,0.04) 45%, transparent 70%)" }}
      />
      <div
        className="mesh-blob-3 absolute bottom-0 left-1/3 h-[36rem] w-[36rem] rounded-full opacity-50 blur-3xl"
        style={{ background: "radial-gradient(circle at center, rgba(34,197,94,0.13) 0%, rgba(34,197,94,0.04) 45%, transparent 70%)" }}
      />
      {/* Yuxarı hava zolağında incə narıncı prişka */}
      <div
        className="mesh-blob-2 absolute -top-56 left-1/2 h-[30rem] w-[30rem] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle at center, rgba(249,115,22,0.10) 0%, transparent 65%)" }}
      />
    </div>
  );
}
