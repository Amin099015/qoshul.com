import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import { RegistrationForms } from "@/components/registration/RegistrationForms";

export const metadata: Metadata = {
  title: "Partnyor Qeydiyyatı",
  description: "Məkan və ya tur şirkəti olaraq Qoshul partnyoru olun — müraciət formu 5 dəqiqədə tamamlanır.",
};

export default function QeydiyyatPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-700">Müraciət</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900">Partnyor qeydiyyatı</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">
            Formu doldurun — müraciətiniz «Təsdiq gözləyir» statusuna düşəcək. Qoshul komandası yoxlamadan sonra
            təsdiq kodu (QSL-XXXX-XX) e-poçtla göndəriləcək. Heç bir şirkət avtomatik panelləşmir.
          </p>
        </div>
        <RegistrationForms />
      </main>
    </PublicShell>
  );
}
