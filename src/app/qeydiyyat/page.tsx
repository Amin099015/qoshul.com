import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { RegistrationForms } from "@/components/registration/RegistrationForms";

export const metadata: Metadata = {
  title: "Partnyor Qeydiyyatı",
  description: "Məkan və ya tur şirkəti olaraq Qoşul partnyoru olun — müraciət formu 5 dəqiqədə tamamlanır.",
};

export default function QeydiyyatPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900">Partnyor qeydiyyatı</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            Formu doldurun — müraciətiniz «Təsdiq gözləyir» statusuna düşəcək. Qoşul komandası yoxlamadan sonra
            təsdiq kodu (QSL-XXXX-XX) e-poçtla göndəriləcək. Heç bir şirkət avtomatik panelləşmir.
          </p>
        </div>
        <RegistrationForms />
      </main>
      <PublicFooter />
    </div>
  );
}
