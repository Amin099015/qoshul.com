import type { Metadata } from "next";
import { Building2, Clock, Headset, Mail, MapPin } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { Reveal } from "@/components/public/Reveal";
import { InfoCard } from "@/components/public/Legal";
import { ContactForm } from "@/components/public/ContactForm";

export const metadata: Metadata = {
  title: "Rəsmi Əlaqə və Dəstək",
  description:
    "Qoşul B2B platforması ilə rəsmi əlaqə: partnyor müraciətləri və texniki dəstək üçün əlaqə forması, rəsmi e-poçt və iş saatları.",
};

export default function ElaQePage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto mt-6 max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Dəstək</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Rəsmi Əlaqə və Dəstək
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-500">
              B2B partnyor müraciətləri, texniki dəstək, abunəlik və ödəniş sualları — hamısı üçün aydın
              kanallar. Bizə yazın, 1 iş günü ərzində cavab veririk.
            </p>
          </div>
        </Reveal>

        {/* Əlaqə kanalları */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <Reveal>
            <InfoCard icon={Mail} tone="green" title="Rəsmi e-poçt">
              <p>
                B2B müraciətlər üçün rəsmi ünvan:{" "}
                <a
                  href="mailto:info@qosul.app"
                  className="font-semibold text-green-700 underline underline-offset-2"
                >
                  info@qosul.app
                </a>
              </p>
              <p className="mt-2">Müraciətinizi e-poçtla da birbaşa göndərə bilərsiniz.</p>
            </InfoCard>
          </Reveal>
          <Reveal delay={90}>
            <InfoCard icon={Clock} tone="orange" title="İş saatları">
              <p>
                Bazar ertəsi – Cümə: <strong className="font-semibold text-slate-700">09:00 – 18:00</strong>{" "}
                (Bakı vaxtı ilə).
              </p>
              <p className="mt-2">Şənbə, bazar günü və bayram günləri müraciətlər növbəli iş günündə cavablanır.</p>
            </InfoCard>
          </Reveal>
          <Reveal delay={180}>
            <InfoCard icon={Headset} tone="green" title="Cavab vaxtı">
              <p>
                Dəstək komandamız hər müraciətə <strong className="font-semibold text-slate-700">1 iş günü</strong>{" "}
                ərzində cavab verir.
              </p>
              <p className="mt-2">Texniki təcili hallarda mövzuda «Texniki dəstək» seçin.</p>
            </InfoCard>
          </Reveal>
        </div>

        {/* Form + yan məlumat */}
        <div className="mt-12 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <Reveal>
            <ContactForm />
          </Reveal>
          <div className="space-y-6">
            <Reveal delay={80}>
              <div className="glass rounded-[2rem] p-7">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
                  <Building2 size={20} aria-hidden />
                </span>
                <h3 className="mt-3.5 font-display text-base font-bold text-slate-900">Hansı müraciətlər? </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-500">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-green-600" aria-hidden />
                    Yeni partnyorluq: məkan və tur şirkəti müraciətləri
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-green-600" aria-hidden />
                    Texniki dəstək: panel, QR check-in, sinxron
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-green-600" aria-hidden />
                    Abunəlik, ödəniş və paket dəyişikliyi
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-green-600" aria-hidden />
                    Məxfilik: məlumat yenilənməsi / silinməsi tələbi
                  </li>
                </ul>
              </div>
            </Reveal>
            <Reveal delay={160}>
              <div className="glass rounded-[2rem] p-7">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
                  <MapPin size={20} aria-hidden />
                </span>
                <h3 className="mt-3.5 font-display text-base font-bold text-slate-900">Partnyor olmaq istəyirsiniz?</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  Müraciət forması 5 dəqiqə çəkir — yoxlamadan keçdikdən sonra təsdiq kodu e-poçtla gəlir.
                </p>
                <a href="/qeydiyyat" className="btn-glass mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-slate-700">
                  Qeydiyyatdan keç
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
