"use client";

// Dashboard (client) — 4 KPI kartı, abunəlik xəbərdarlıq zolağı, canlı fəaliyyət lenti
// (5 saniyədə bir yenilənir — real vaxt hissi), sürətli aksiya düyməsi.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Phone, Smartphone, TriangleAlert } from "lucide-react";
import { STATUS_LABELS } from "@/lib/constants";
import { fmtTimeAgo } from "@/lib/utils";

interface Dash {
  partner: { name: string; type: string; status: string };
  kpis: { todayReservations: number; activeListings: number; occupancy: number; availableSeats: number };
  subscription: { planName: string; planCode: string; endAt: string; daysLeft: number; amount: number; warning: boolean } | null;
  activity: { id: string; customerName: string; seatNumber: number | null; source: string; status: string; createdAt: string }[];
  suspended?: boolean;
}

export function DashboardClient({ partnerType }: { partnerType: "VENUE" | "TOUR" }) {
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/partner/dashboard", { cache: "no-store" });
        if (res.status === 401) { window.location.href = "/giris"; return; }
        const d = await res.json();
        if (alive) setData(d);
      } catch {
        if (alive) setError("Dashboard yüklənə bilmədi — səhifəni yeniləyin.");
      }
    }
    load();
    const t = setInterval(load, 5000); // Canlı Fəaliyyət Lenti
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (error) return <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />)}</div>
        <div className="h-72 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (data.suspended) {
    return (
      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-8 text-center">
        <h2 className="text-xl font-extrabold text-orange-700">Partnyor dayandırılıb</h2>
        <p className="mt-2 text-sm text-orange-700">Abunəliyi yenilədikdən sonra panel tam açılır. «Abunəlik və Ödənişlər» bölməsinə keçin.</p>
        <Link href="/panel/abunelik" className="mt-4 inline-block rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">Abunəliyə keç →</Link>
      </div>
    );
  }

  const kpiCards = [
    { label: "Bu günün yeni rezervasiyaları (App-dən)", value: data.kpis.todayReservations, tone: "text-slate-900" },
    { label: data.partner.type === "TOUR" ? "Aktiv turlar / elanlar" : "Aktiv elanlar", value: data.kpis.activeListings, tone: "text-slate-900" },
    { label: "Ümumi doluluq faizi", value: `${data.kpis.occupancy}%`, tone: "text-green-700" },
    { label: data.partner.type === "TOUR" ? "Qalan boş yerlər" : "Qalan boş masalar / yerlər", value: data.kpis.availableSeats, tone: "text-orange-600" },
  ];

  return (
    <div className="space-y-6">
      {/* Abunəlik xəbərdarlıq zolağı — bitməsinə 7 gündən az qalıbsa narıncı */}
      {data.subscription?.warning && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-300 bg-orange-50 px-5 py-3.5">
          <p className="flex items-center gap-2 text-sm font-bold text-orange-700">
            <TriangleAlert size={16} aria-hidden />
            Paketinizin bitməsinə {data.subscription.daysLeft} gün qaldı — kəsintisiz yayım üçün yeniləyin.
          </p>
          <Link href="/panel/abunelik" className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600">Yenilə →</Link>
        </div>
      )}

      {/* 4 KPI kartı */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">{k.label}</p>
            <p className={`mt-2 text-3xl font-extrabold ${k.tone}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Sürətli aksiya */}
      <div className="flex flex-wrap gap-3">
        {partnerType === "TOUR" ? (
          <Link href="/panel/turlar" className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800">+ Yeni tur yarat</Link>
        ) : (
          <Link href="/panel/mekan" className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800">+ Boş yer / kampaniya əlavə et</Link>
        )}
        <Link href="/panel/rezervasiyalar" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Rezervasiyalara bax</Link>
      </div>

      {/* Canlı Fəaliyyət Lenti — real vaxtda mobil tətbiqdən gələn son 10 əməliyyat */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Canlı fəaliyyət lenti</h2>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-green-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" /> 5 saniyədə bir yenilənir
          </span>
        </div>
        <ul className="divide-y divide-slate-100">
          {data.activity.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-slate-400">Hələ rezervasiya yoxdur — tura/məkana elan dərc edildikdən sonra App-dən gələn müraciətlər burada yanır.</li>
          )}
          {data.activity.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-5 py-3.5">
              <span className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center ${a.status === "CHECKED_IN" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-600"}`}>
                {a.source === "APP" ? <Smartphone size={14} aria-hidden /> : <Phone size={14} aria-hidden />}
              </span>
              <p className="flex-1 text-sm text-slate-700">
                <strong>{a.customerName}</strong>
                {a.seatNumber ? ` — Oturacaq #${a.seatNumber} rezerv edildi` : " — rezervasiya əməliyyatı"}
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">{STATUS_LABELS[a.status] ?? a.status}</span>
              </p>
              <span className="shrink-0 text-xs text-slate-400">{fmtTimeAgo(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Abunəlik statusu */}
      {data.subscription && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-400">Aktiv paket</p>
            <p className="text-base font-bold text-slate-900">{data.subscription.planName}</p>
          </div>
          <p className="text-sm text-slate-500">Bitmə tarixi: <strong className="text-slate-700">{new Date(data.subscription.endAt).toLocaleDateString("az")}</strong></p>
          <Link href="/panel/abunelik" className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">İdarə et</Link>
        </div>
      )}
    </div>
  );
}
