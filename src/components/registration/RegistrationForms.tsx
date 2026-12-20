"use client";

// PARTNYOR QEYDİYYAT FORMALARI — Bölmə 5 (mobil tətbiqdən 1:1 köçürmə)
// 2 Tab: Məkan qeydiyyatı / Tur şirkəti qeydiyyatı
// Desktop: sol 60% forma sahələri, sağ 40% sticky xəritə + foto + göndər bloku
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Bus, Check, MapPin, Send } from "lucide-react";
import { Tabs, Alert, inputCls } from "@/components/ui/kit";
import { QosulMascots } from "@/components/ui/Logo";
import { PhotoUploader } from "./PhotoUploader";
import { AMENITIES, VENUE_CATEGORIES, TOUR_CATEGORIES, VENUE_LOCATION_TYPES } from "@/lib/constants";
import { isValidEmail, isValidPhone, isValidTime } from "@/lib/utils";

// Xəritə yalnız brauzerdə yüklənir (Leaflet window tələb edir)
const MapPicker = dynamic(() => import("./MapPicker").then((m) => m.MapPicker), {
  ssr: false,
  loading: () => <div className="h-[280px] animate-pulse rounded-xl bg-slate-100" />,
});

const emptyVenue = {
  businessName: "", phone: "+994 ", email: "", category: "", subcategory: "",
  locationType: "", tableCount: "", addressText: "", capacity: "", areaSqm: "", openTime: "", closeTime: "",
};
const emptyTour = {
  businessName: "", phone: "+994 ", email: "", category: "", subcategory: "",
  addressText: "", fleetDescription: "",
};

export function RegistrationForms() {
  const [tab, setTab] = useState<"venue" | "tour">("venue");
  const [venue, setVenue] = useState(emptyVenue);
  const [tour, setTour] = useState(emptyTour);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [venuePhotos, setVenuePhotos] = useState<string[]>([]);
  const [tourPhotos, setTourPhotos] = useState<string[]>([]);
  const [pin, setPin] = useState<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ appNumber: string } | null>(null);
  const [serverError, setServerError] = useState("");

  const categories = tab === "venue" ? VENUE_CATEGORIES : TOUR_CATEGORIES;
  const subcats = useMemo(() => (venue.category ? VENUE_CATEGORIES[venue.category] ?? [] : tour.category ? TOUR_CATEGORIES[tour.category] ?? [] : []), [tab, venue.category, tour.category]);

  function toggleAmenity(a: string) {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  function setV(field: string, value: string | number) {
    setVenue((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }
  function setT(field: string, value: string) {
    setTour((t) => ({ ...t, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  function validateVenue(): boolean {
    const e: Record<string, string> = {};
    if (venue.businessName.trim().length < 2) e.businessName = "Məkanın adı ən azı 2 simvol olmalıdır.";
    if (!isValidPhone(venue.phone)) e.phone = "Telefon +994 formatında olmalıdır (məs. +994 50 000 00 00).";
    if (!isValidEmail(venue.email)) e.email = "Düzgün e-poçt ünvanı yazın — təsdiq kodu bu ünvana göndəriləcək.";
    if (!venue.category) e.category = "Kateqoriya seçin.";
    if (pin.lat === null || pin.lng === null) e.map = "Xəritədə məkanın yerini pinləyin.";
    if (venue.addressText.trim().length < 3) e.addressText = "Pinin üzərinə açıq ünvan yazın — küçə, bina, istiqamət.";
    const cap = parseInt(venue.capacity, 10);
    if (!cap || cap < 1 || cap > 10000) e.capacity = "Ümumi tutum üçün müsbət tam ədəd yazın (1–10000).";
    const tables = parseInt(venue.tableCount, 10);
    if (!tables || tables < 1 || tables > 2000) e.tableCount = "Masa sayı üçün müsbət tam ədəd yazın (1–2000).";
    const area = parseFloat(venue.areaSqm);
    if (!area || area <= 0) e.areaSqm = "Sahə üçün müsbət ədəd yazın.";
    if (!isValidTime(venue.openTime)) e.openTime = "Açılış saatı HH:MM formatında olmalıdır.";
    if (!isValidTime(venue.closeTime)) e.closeTime = "Bağlanma saatı HH:MM formatında olmalıdır.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function validateTour(): boolean {
    const e: Record<string, string> = {};
    if (tour.businessName.trim().length < 2) e.businessName = "Şirkətin adı ən azı 2 simvol olmalıdır.";
    if (!isValidPhone(tour.phone)) e.phone = "Telefon +994 formatında olmalıdır (məs. +994 50 000 00 00).";
    if (!isValidEmail(tour.email)) e.email = "Düzgün e-poçt ünvanı yazın — təsdiq kodu bu ünvana göndəriləcək.";
    if (!tour.category) e.category = "Kateqoriya seçin.";
    if (pin.lat === null || pin.lng === null) e.map = "Xəritədə ofis/başlanğıc nöqtəsini pinləyin.";
    if (tour.addressText.trim().length < 3) e.addressText = "Açıq görüş/ofis ünvanı yazın.";
    if (tour.fleetDescription.trim().length < 2) e.fleetDescription = "Parkın həcmini yazın (məs. 3 minibus və ya 2 avtobus).";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError("");
    const isVenue = tab === "venue";
    const valid = isVenue ? validateVenue() : validateTour();
    if (!valid) {
      document.getElementById("qosul-form-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setSubmitting(true);
    try {
      const payload = isVenue
        ? {
            type: "VENUE",
            businessName: venue.businessName.trim(),
            phone: venue.phone.trim(),
            email: venue.email.trim(),
            category: venue.category,
            subcategory: venue.subcategory || null,
            locationType: venue.locationType,
            tableCount: parseInt(venue.tableCount, 10),
            lat: pin.lat, lng: pin.lng,
            addressText: venue.addressText.trim(),
            capacity: parseInt(venue.capacity, 10),
            areaSqm: parseFloat(venue.areaSqm),
            openTime: venue.openTime,
            closeTime: venue.closeTime,
            amenities,
            photos: venuePhotos,
          }
        : {
            type: "TOUR",
            businessName: tour.businessName.trim(),
            phone: tour.phone.trim(),
            email: tour.email.trim(),
            category: tour.category,
            subcategory: tour.subcategory || null,
            lat: pin.lat, lng: pin.lng,
            addressText: tour.addressText.trim(),
            fleetDescription: tour.fleetDescription.trim(),
            photos: tourPhotos,
          };

      const res = await fetch("/api/public/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Müraciət göndərilə bilmədi — bir azdan yenidən cəhd edin.");
        return;
      }
      setResult({ appNumber: data.appNumber });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError("Şəbəkə xətası — yenidən cəhd edin.");
    } finally {
      setSubmitting(false);
    }
  }

  // ---- UĞUR EKRANI: müraciət göndərildi (maskot icazəlidir) ----
  if (result) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm animate-fade-up">
        <QosulMascots />
        <h2 className="mt-6 text-2xl font-extrabold text-slate-900">Müraciətiniz göndərildi</h2>
        <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-green-800">
          <p className="text-sm">Müraciət nömrəniz:</p>
          <p className="text-xl font-extrabold tracking-wide">{result.appNumber}</p>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          Müraciətiniz <strong>«Təsdiq gözləyir»</strong> statusuna düşdü. Qoshul komandası məlumatları yoxlayacaq;
          təsdiqləndikdə <strong>təsdiq kodu (QSL-XXXX-XX)</strong> e-poçt ünvanınıza göndəriləcək.
        </p>
        <div className="mt-6 rounded-xl bg-blue-50 px-4 py-3 text-xs text-blue-700">
          Kod 72 saat ərzində keçərlidir, yalnız yazdığınız e-poçta bağlıdır və tək istifadəlikdir.
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/giris" className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800">Kodla girişə keç →</Link>
          <button onClick={() => { setResult(null); setPin({ lat: null, lng: null }); }} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Yeni müraciət
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="qosul-form-top">
      <Tabs
        active={tab}
        onChange={(t) => { setTab(t as "venue" | "tour"); setErrors({}); setPin({ lat: null, lng: null }); }}
        tabs={[
          { id: "venue", label: "Məkan qeydiyyatı", icon: <MapPin size={16} aria-hidden /> },
          { id: "tour", label: "Tur şirkəti qeydiyyatı", icon: <Bus size={16} aria-hidden /> },
        ]}
      />

      <p className="mt-4 text-sm text-slate-500">
        {tab === "venue"
          ? "Şirkət hesabı üçün məkan müraciəti. Təsdiqləndikdən sonra məkanının admin paneli açılır — rezervasiyalar, zonalar, təkliflər bir paneldə."
          : "Turlarını Qoshul-da yayımla: mərhələlər (toplanış, marşrut, düşərgə, aktivliklər) avtomatik tətbiqin vahid event cədvəlinə düşür — istifadəçilər həm tura, həm ayrı-ayrı aktivliklərə qoşulur."}
      </p>

      <div className="mt-4 text-right">
        <Link href="/giris" className="text-sm font-semibold text-green-700 underline underline-offset-2 hover:text-green-800">
          Artıq təsdiq kodun var? Admin panelə daxil ol →
        </Link>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-5">
        {/* SOL 60% — forma sahələri */}
        <div className="space-y-5 lg:col-span-3">
          {serverError && <Alert tone="error">{serverError}</Alert>}

          {tab === "venue" ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <FieldLabel req>Məkanın adı</FieldLabel>
                  <input className={inputCls} placeholder="məs. Nurgül Lounge" value={venue.businessName} onChange={(e) => setV("businessName", e.target.value)} />
                  <FieldError e={errors.businessName} />
                </label>

                <label className="block">
                  <FieldLabel req>Əlaqə telefonu</FieldLabel>
                  <input className={inputCls} placeholder="+994 50 000 00 00" value={venue.phone} onChange={(e) => setV("phone", e.target.value)} />
                  <HintText>geri dönüş və şərtlərin razılaşdırılması üçün</HintText>
                  <FieldError e={errors.phone} />
                </label>

                <label className="block">
                  <FieldLabel req>Rəsmi e-poçt ünvanı</FieldLabel>
                  <input className={inputCls} placeholder="info@mekan.az" value={venue.email} onChange={(e) => setV("email", e.target.value)} />
                  <HintText strong>Təsdiq kodu bu ünvana göndəriləcək!</HintText>
                  <FieldError e={errors.email} />
                </label>

                <label className="block">
                  <FieldLabel req>Kateqoriya</FieldLabel>
                  <select className={inputCls} value={venue.category} onChange={(e) => { setV("category", e.target.value); setV("subcategory", ""); }}>
                    <option value="">Kateqoriya seç</option>
                    {Object.keys(VENUE_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <FieldError e={errors.category} />
                </label>

                <label className="block">
                  <span className="text-sm font-semibold text-slate-700">Alt-kateqoriya</span>
                  <select className={inputCls} value={venue.subcategory} onChange={(e) => setV("subcategory", e.target.value)} disabled={!venue.category}>
                    <option value="">Alt-kateqoriya seç</option>
                    {subcats.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>

                <div className="sm:col-span-2">
                  <FieldLabel req>Yerləşmə növü</FieldLabel>
                  <div className="flex flex-wrap gap-2.5">
                    {VENUE_LOCATION_TYPES.map((t) => (
                      <button
                        type="button"
                        key={t.value}
                        onClick={() => setV("locationType", t.value)}
                        className={`flex min-w-[110px] flex-col rounded-xl border-2 px-4 py-2.5 text-center transition ${
                          venue.locationType === t.value ? "border-green-700 bg-green-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <span className="text-sm font-extrabold text-slate-900">{t.label}</span>
                      </button>
                    ))}
                  </div>
                  <FieldError e={errors.locationType} />
                </div>

                <label className="block">
                  <FieldLabel req>Ünvan təsdiqi</FieldLabel>
                  <input className={inputCls} placeholder="məs. Nərimanov r-nu, Ə. Haqverdiyev pr. 12" value={venue.addressText} onChange={(e) => setV("addressText", e.target.value)} />
                  <HintText>Pinin üzərinə açıq ünvan yaz — küçə, bina, istiqamət.</HintText>
                  <FieldError e={errors.addressText} />
                </label>

                <div className="grid grid-cols-3 gap-4">
                  <label className="block">
                    <FieldLabel req>Ümumi tutum (nəfər)</FieldLabel>
                    <input type="number" min={1} max={10000} className={inputCls} placeholder="120" value={venue.capacity} onChange={(e) => setV("capacity", e.target.value)} />
                    <FieldError e={errors.capacity} />
                  </label>
                  <label className="block">
                    <FieldLabel req>Masa sayı</FieldLabel>
                    <input type="number" min={1} max={2000} className={inputCls} placeholder="28" value={venue.tableCount} onChange={(e) => setV("tableCount", e.target.value)} />
                    <HintText>Ümumi masa/stejka sayı</HintText>
                    <FieldError e={errors.tableCount} />
                  </label>
                  <label className="block">
                    <FieldLabel req>Sahəsi (m²)</FieldLabel>
                    <input type="number" min={1} step="any" className={inputCls} placeholder="240" value={venue.areaSqm} onChange={(e) => setV("areaSqm", e.target.value)} />
                    <FieldError e={errors.areaSqm} />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="block">
                    <FieldLabel req>Açılış saatı</FieldLabel>
                    <input type="time" className={inputCls} value={venue.openTime} onChange={(e) => setV("openTime", e.target.value)} />
                    <HintText>24 saatlıq format (HH:MM)</HintText>
                    <FieldError e={errors.openTime} />
                  </label>
                  <label className="block">
                    <FieldLabel req>Bağlanma saatı</FieldLabel>
                    <input type="time" className={inputCls} value={venue.closeTime} onChange={(e) => setV("closeTime", e.target.value)} />
                    <HintText>24 saatlıq format (HH:MM)</HintText>
                    <FieldError e={errors.closeTime} />
                  </label>
                </div>
              </div>

              {/* 16 xüsusiyyət teqi */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-700">Xüsusiyyətlər <span className="font-normal text-slate-400">(istəyə bağlı, çoxseçimli)</span></p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {AMENITIES.map((a) => {
                    const on = amenities.includes(a);
                    return (
                      <button
                        type="button"
                        key={a}
                        onClick={() => toggleAmenity(a)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          on ? "border-green-700 bg-green-100 text-green-800 shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {on && <Check size={11} strokeWidth={3} className="mr-1 inline" aria-hidden />}
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <FieldLabel req>Şirkətin adı</FieldLabel>
                  <input className={inputCls} placeholder="məs. Xəzər Travel" value={tour.businessName} onChange={(e) => setT("businessName", e.target.value)} />
                  <FieldError e={errors.businessName} />
                </label>

                <label className="block">
                  <FieldLabel req>Əlaqə telefonu</FieldLabel>
                  <input className={inputCls} placeholder="+994 50 000 00 00" value={tour.phone} onChange={(e) => setT("phone", e.target.value)} />
                  <HintText>müraciətlər üçün — zəng və WhatsApp</HintText>
                  <FieldError e={errors.phone} />
                </label>

                <label className="block">
                  <FieldLabel req>Rəsmi e-poçt ünvanı</FieldLabel>
                  <input className={inputCls} placeholder="info@tur.az" value={tour.email} onChange={(e) => setT("email", e.target.value)} />
                  <HintText strong>Təsdiq kodu bu e-poçta göndəriləcək</HintText>
                  <FieldError e={errors.email} />
                </label>

                <label className="block">
                  <FieldLabel req>Kateqoriya</FieldLabel>
                  <select className={inputCls} value={tour.category} onChange={(e) => { setT("category", e.target.value); setT("subcategory", ""); }}>
                    <option value="">Kateqoriya seç</option>
                    {Object.keys(TOUR_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <FieldError e={errors.category} />
                </label>

                <label className="block">
                  <span className="text-sm font-semibold text-slate-700">Alt-kateqoriya</span>
                  <select className={inputCls} value={tour.subcategory} onChange={(e) => setT("subcategory", e.target.value)} disabled={!tour.category}>
                    <option value="">Alt-kateqoriya seç</option>
                    {subcats.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>

                <label className="block sm:col-span-2">
                  <FieldLabel req>Ünvan təsdiqi</FieldLabel>
                  <input className={inputCls} placeholder="məs. Bakı, İçərişəhər, Qız Qalası yanı" value={tour.addressText} onChange={(e) => setT("addressText", e.target.value)} />
                  <HintText>Açıq görüş/ofis ünvanı</HintText>
                  <FieldError e={errors.addressText} />
                </label>

                <label className="block sm:col-span-2">
                  <FieldLabel req>Parkın həcmi / nəqliyyat sayı</FieldLabel>
                  <input className={inputCls} placeholder="məs. 3 minibus" value={tour.fleetDescription} onChange={(e) => setT("fleetDescription", e.target.value)} />
                  <HintText>məs. 3 minibus və ya 2 avtobus</HintText>
                  <FieldError e={errors.fleetDescription} />
                </label>
              </div>
            </>
          )}
        </div>

        {/* SAĞ 40% — sticky xəritə + foto + göndər bloku */}
        <div className="lg:col-span-2">
          <div className="space-y-5 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <FieldLabel req>{tab === "venue" ? "Xəritədə məkanın yeri" : "Xəritədə ofis / başlanğıc nöqtəsi"}</FieldLabel>
              <MapPicker lat={pin.lat} lng={pin.lng} onChange={(lat, lng) => setPin({ lat, lng })} height={280} />
              {tab === "tour" && <HintText>istifadəçilər turların başlanğıc nöqtəsini elə orada görəcək.</HintText>}
              <FieldError e={errors.map} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <FieldLabel>{tab === "venue" ? "Əsas şəkillər" : "Şəkillər"}</FieldLabel>
              {tab === "venue"
                ? <PhotoUploader photos={venuePhotos} setPhotos={setVenuePhotos} min={1} />
                : <PhotoUploader photos={tourPhotos} setPhotos={setTourPhotos} />}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <button
                onClick={submit}
                disabled={submitting}
                className="w-full rounded-xl bg-green-700 px-4 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-green-800 disabled:opacity-50"
              >
                {submitting ? "Göndərilir..." : <span className="inline-flex items-center gap-2"><Send size={15} aria-hidden /> Göndər — müraciəti tamamla</span>}
              </button>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                «Göndər» basılanda məlumatlar Qoshul komandasının rəsmi e-poçtuna yönləndirilir və müraciət
                <strong> «Təsdiq gözləyir»</strong> statusuna düşür.
              </p>
              <Link href="/giris" className="mt-3 inline-block text-xs font-semibold text-blue-600 underline underline-offset-2">
                İşçisən? Biznes (işçi) rejimini aç →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FieldLabel({ children, req }: { children: React.ReactNode; req?: boolean }) {
  return (
    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
      {children}
      {req && <span className="text-red-600"> *</span>}
    </span>
  );
}
function HintText({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return <span className={`mt-1 block text-xs ${strong ? "font-semibold text-orange-600" : "text-slate-500"}`}>{children}</span>;
}
function FieldError({ e }: { e?: string }) {
  return e ? <span className="mt-1 block text-xs font-medium text-red-600">{e}</span> : null;
}
