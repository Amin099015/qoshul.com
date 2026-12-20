"use client";

// AVTOBUS OTURACAQ XƏRİTƏSİ — Qoshulun ən güclü B2B satış üstünlüyü (Bölmə 7.2)
// Boş (yaşıl) • Hold (sarı) • App-rezerv (narıncı) • Oflayn bağlı (tünd boz)
// Klik: Boş/Oflayn oturacaqları admin oflayn bağlayır/açır; rezervli oturacağa
// basanda iştirakçının məlumatı çıxır. 3 saniyədə bir avtomatik yenilənir (real vaxt).
import { useCallback, useEffect, useState } from "react";
import { BusFront } from "lucide-react";
import { Modal, Badge } from "@/components/ui/kit";
import { SEAT_STATUS, STATUS_LABELS } from "@/lib/constants";

interface SeatView {
  seatNumber: number;
  status: "AVAILABLE" | "HOLD" | "BOOKED" | "BLOCKED_OFFLINE";
  reservation: {
    id: string; customerName: string; customerPhone: string | null;
    source: string; status: string; checkedInAt: string | null;
  } | null;
}

interface GridConfig { rows: number; cols: number; aisleAfterCol?: number }

export function SeatMap({ tourId, busName }: { tourId: string; busName: string | null }) {
  const [seats, setSeats] = useState<SeatView[]>([]);
  const [grid, setGrid] = useState<GridConfig | null>(null);
  const [selected, setSelected] = useState<SeatView | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [busySeat, setBusySeat] = useState<number | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/partner/tours/${tourId}/seats`, { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    setSeats(d.seats);
    setGrid(d.gridConfig);
  }, [tourId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000); // Veb ↔ App real vaxt
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function onSeatClick(seat: SeatView) {
    if (seat.status === "BOOKED") {
      setSelected(seat);
      return;
    }
    if (seat.status === "HOLD") {
      setToast({ ok: false, text: `Oturacaq #${seat.seatNumber} hazırda tətbiqdə ödəniş/təsdiq ekranındadır (5 dəq kilid).` });
      return;
    }
    // AVAILABLE / BLOCKED_OFFLINE → oflayn bağla/aç (Race-safe şərtli update)
    setBusySeat(seat.seatNumber);
    try {
      const res = await fetch(`/api/partner/tours/${tourId}/seats`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seatNumber: seat.seatNumber }),
      });
      const d = await res.json();
      if (!res.ok) {
        setToast({ ok: false, text: d.error ?? "Əməliyyat alınmadı." });
      } else {
        setToast({
          ok: true,
          text: d.status === "BLOCKED_OFFLINE"
            ? `Oturacaq #${seat.seatNumber} oflayn bağlandı — tətbiqdə dərhal «Dolu» görünür.`
            : `Oturacaq #${seat.seatNumber} yenidən satışa açıldı.`,
        });
      }
      load();
    } finally {
      setBusySeat(null);
    }
  }

  if (seats.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
        Bu tur üçün nəqliyyat seçilməyib — «Tur yarat/redaktə et» formasından avtobus növü seçin,
        oturacaq sxemi avtomatik yaranır.
      </div>
    );
  }

  const cols = grid?.cols ?? 4;
  const rows = grid?.rows ?? Math.ceil(seats.length / cols);
  const aisleAfter = grid?.aisleAfterCol ?? 2;

  const counts = {
    available: seats.filter((s) => s.status === "AVAILABLE").length,
    hold: seats.filter((s) => s.status === "HOLD").length,
    booked: seats.filter((s) => s.status === "BOOKED").length,
    offline: seats.filter((s) => s.status === "BLOCKED_OFFLINE").length,
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Oturacaq xəritəsi</h3>
          <p className="text-xs text-slate-500">{busName} — kliklə oflayn bağla/aç, rezervli oturacağın məlumatına bax</p>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-green-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" /> 3 saniyədə bir yenilənir
        </span>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-semibold">
        <LegendSwatch cls="border-green-600 bg-green-100 text-green-800" label={`Boş (${counts.available})`} />
        <LegendSwatch cls="border-amber-500 bg-amber-100 text-amber-800" label={`Müvəqqəti kilid (${counts.hold})`} />
        <LegendSwatch cls="border-orange-600 bg-orange-500 text-white" label={`App rezervasiyası (${counts.booked})`} />
        <LegendSwatch cls="border-slate-500 bg-slate-400 text-white" label={`Oflayn bağlı (${counts.offline})`} />
      </div>

      {/* Avtobus gövdəsi */}
      <div className="mt-5 rounded-3xl border-2 border-slate-300 bg-slate-50 p-4 sm:p-6">
        <div className="mb-3 flex justify-center">
          <div className="flex items-center gap-2 rounded-xl bg-slate-200 px-4 py-1.5 text-xs font-bold text-slate-500">
            <BusFront size={14} aria-hidden /> Sürücü
          </div>
        </div>
        <div className="flex flex-col items-center gap-2.5">
          {Array.from({ length: rows }).map((_, r) => (
            <div key={r} className="flex items-center justify-center gap-2.5">
              {Array.from({ length: cols }).map((_, c) => {
                const idx = r * cols + c;
                const seat = seats[idx];
                if (!seat) return <span key={c} className="w-[52px]" />;
                const afterAisle = c + 1 === aisleAfter;
                const st = SEAT_STATUS[seat.status];
                const isBusy = busySeat === seat.seatNumber;
                return (
                  <div key={c} className={afterAisle ? "mr-5 sm:mr-7" : ""}>
                    <button
                      onClick={() => onSeatClick(seat)}
                      disabled={isBusy}
                      title={`${seat.seatNumber} — ${st.label}`}
                      className={`flex h-11 w-[52px] items-center justify-center rounded-lg border-2 text-xs font-extrabold transition hover:scale-105 active:scale-95 ${
                        seat.status === "AVAILABLE" ? "border-green-600 bg-green-100 text-green-800"
                        : seat.status === "HOLD" ? "border-amber-500 bg-amber-100 text-amber-800"
                        : seat.status === "BOOKED" ? "border-orange-600 bg-orange-500 text-white"
                        : "border-slate-500 bg-slate-400 text-white"
                      } ${isBusy ? "animate-pulse" : ""}`}
                    >
                      {isBusy ? "…" : seat.seatNumber}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${toast.ok ? "bg-green-50 text-green-800" : "bg-orange-50 text-orange-700"}`}>
          {toast.text}
        </div>
      )}

      {/* İştirakçı məlumat modalı */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Oturacaq #${selected?.seatNumber} — rezervasiya məlumatı`}>
        {selected?.reservation ? (
          <div className="space-y-3 text-sm">
            <InfoRow label="İştirakçı adı" value={selected.reservation.customerName} />
            <InfoRow label="Telefon" value={selected.reservation.customerPhone ?? "—"} />
            <InfoRow label="Mənbə" value={selected.reservation.source === "APP" ? "Qoshul App (mobil tətbiq)" : "Oflayn"} />
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Status</span>
              <Badge tone={selected.reservation.status === "CHECKED_IN" ? "green" : "orange"}>
                {STATUS_LABELS[selected.reservation.status] ?? selected.reservation.status}
              </Badge>
            </div>
            <InfoRow label="Check-in" value={selected.reservation.checkedInAt ? `Gəldi — ${new Date(selected.reservation.checkedInAt).toLocaleString("az")}` : "Hələ gəlməyib"} />
            <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-700">
              Bu oturacaq Qoshul tətbiqindən rezerv olunub — oflayn bağlana bilməz.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Rezervasiya məlumatı tapılmadı.</p>
        )}
      </Modal>
    </div>
  );
}

function LegendSwatch({ cls, label }: { cls: string; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 ${cls}`}>
      <span className="h-2.5 w-2.5 rounded-sm bg-current opacity-60" />
      {label}
    </span>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
      <span className="text-slate-400">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  );
}
