import type { ReactNode } from "react";
import { AmbientBackground } from "./AmbientBackground";
import { PublicHeader } from "./PublicHeader";
import { PublicFooter } from "./PublicFooter";

// Bütün ictimai səhifələrin ortaq örtüyü: ambient mesh fon + üzən şüşə navbar + şüşə footer.
// Header `fixed` olduğu üçün adi səhifələrdə main yuxarıdan boşluq alır; foto-fonlu
// (full-bleed) hero səhifələrində isə `bleed` ilə həmin boşluq silinir və şəkil
// ekranın ən yuxarı kənarına (top: 0) qədər uzanır — header birbaşa şəklin üzərində oturur.
export function PublicShell({
  children,
  bleed = false,
}: {
  children: ReactNode;
  bleed?: boolean;
}) {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <AmbientBackground />
      <PublicHeader />
      <main className={`relative z-10 ${bleed ? "" : "pt-[5.5rem]"}`}>{children}</main>
      <div className="relative z-10">
        <PublicFooter />
      </div>
    </div>
  );
}
