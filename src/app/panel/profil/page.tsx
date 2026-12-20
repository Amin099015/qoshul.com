import type { Metadata } from "next";
import { ProfileMediaClient } from "@/components/panel/ProfileMediaClient";

export const metadata: Metadata = {
  title: "Profil və Media",
  description: "Partnyor profilinizin Instagram tipli idarəetmə mərkəzi — profil fotosu, şəkil qalereyası və Reels.",
};

export default function PanelProfilPage() {
  return (
    <div className="py-6">
      <div className="mx-auto mb-5 max-w-5xl px-1">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Profil və Media</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Partnyor profilinizin canlı görünüşü — foto, qalereya, Reels və elanlar bir yerdə idarə olunur.
        </p>
      </div>
      <ProfileMediaClient />
    </div>
  );
}
