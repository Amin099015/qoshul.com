"use client";

// Canlı Turlar / Məkanlar Vitrini — filtr zolağı + kartlar (Bölmə 4.3)
import { useCallback, useEffect, useState } from "react";
import { TourCard, VenueCard, type TourCardData, type VenueCardData } from "./Cards";
import { Button, inputCls } from "@/components/ui/kit";
import { CITIES } from "@/lib/constants";

type Mode = "tour" | "venue";

const TOUR_CATS = ["Daxili turlar", "Ekoturizm", "Dağçılıq", "Xarici turlar", "Aktiv turlar", "Mədəni turlar"];
const VENUE_CATS = ["Restoran", "Kafe", "Lounge", "Pub", "Əyləncə mərkəzi"];

export function ShowcaseBrowser({ mode }: { mode: Mode }) {
  const [tours, setTours] = useState<TourCardData[]>([]);
  const [venues, setVenues] = useState<VenueCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [empty, setEmpty] = useState(false);

  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ type: mode });
    if (city) p.set("city", city);
    if (category) p.set("category", category);
    if (mode === "tour") {
      if (date) p.set("date", new Date(date).toISOString());
      if (maxPrice) p.set("maxPrice", maxPrice);
    }
    const res = await fetch(`/api/public/showcase?${p.toString()}`, { cache: "no-store" });
    const data = await res.json();
    setTours(data.tours ?? []);
    setVenues(data.venues ?? []);
    setEmpty(mode === "tour" ? (data.tours ?? []).length === 0 : (data.venues ?? []).length === 0);
    setLoading(false);
  }, [mode, city, category, date, maxPrice]);

  useEffect(() => {
    load();
  }, [load]);

  const reset = () => { setCity(""); setCategory(""); setDate(""); setMaxPrice(""); };

  return (
    <div>
      {/* Filtr Zolağı: Kateqoriya, Şəhər, Tarix, Qiymət aralığı */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Kateqoriya</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} min-w-[170px]`}>
            <option value="">Hamısı</option>
            {(mode === "tour" ? TOUR_CATS : VENUE_CATS).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Şəhər</label>
          <select value={city} onChange={(e) => setCity(e.target.value)} className={`${inputCls} min-w-[150px]`}>
            <option value="">Bütün şəhərlər</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {mode === "tour" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Tarix (bu gündən)</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} min-w-[150px]`} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Maks. qiymət (₼)</label>
              <input type="number" min="0" placeholder="məs. 50" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={`${inputCls} min-w-[130px]`} />
            </div>
          </>
        )}
        <Button variant="secondary" size="md" onClick={reset}>Sıfırla</Button>
      </div>

      {/* Nəticələr */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
          ))}
        </div>
      ) : empty ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <p className="text-lg font-bold text-slate-700">Bu filtrə uyğun nəticə tapılmadı</p>
          <p className="mt-2 text-sm text-slate-500">Filtrləri sıfırlayıb yenidən cəhd edin — və ya partnyor olaraq ilk aktivliyi siz yaradın.</p>
          <div className="mt-6"><Button variant="secondary" onClick={reset}>Filtrleri sıfırla</Button></div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {mode === "tour"
            ? tours.map((t) => <TourCard key={t.id} tour={t} />)
            : venues.map((v) => <VenueCard key={v.id} venue={v} />)}
        </div>
      )}

      {!loading && !empty && (
        <p className="mt-8 text-center text-xs text-slate-400">
          Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir.
        </p>
      )}
    </div>
  );
}
