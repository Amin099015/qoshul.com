import type { ReactNode } from "react";
import { AmbientBackground } from "./AmbientBackground";
import { PublicHeader } from "./PublicHeader";
import { PublicFooter } from "./PublicFooter";

// Bütün ictimai səhifələrin ortaq örtüyü: ambient mesh fon + üzən şüşə navbar + şüşə footer.
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <AmbientBackground />
      <PublicHeader />
      <main className="relative z-10">{children}</main>
      <div className="relative z-10">
        <PublicFooter />
      </div>
    </div>
  );
}
