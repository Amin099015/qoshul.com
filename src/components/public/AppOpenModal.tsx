"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/kit";
import { BRAND } from "@/lib/constants";

// MODAL: 'QOSHUL TƏTBİQİNDƏ AÇ VƏ YERİNİ TUT' — Bölmə 4.3
// Kompüterdə QR, telefonda deep link + mağaza keçidləri.
// Depozit tələbi — Rust /api/media/public/profile-dən oxunur və modalda aydın göstərilir:
//   * masa/kabinet depozitləri (məkanlar) hər bir yer üzrə sətir-sətir;
//   * tur rezervasiyası üçün qlobal depozit tələbi.
function DepositNotice({ itemId }: { itemId: string }) {
  const [deposit, setDeposit] = useState<{ enabled: boolean; amount: number; per: string; note: string } | null>(null);
  const [spaces, setSpaces] = useState<{ label: string; kind: string; zone: string; depositEnabled: boolean; depositAmount: number; depositNote: string }[]>([]);

  useEffect(() => {
    if (!itemId) return;
    (async () => {
      try {
        const res = await fetch(`/api/public/deposit?targetId=${encodeURIComponent(itemId)}`, { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setDeposit(d.deposit);
          setSpaces(Array.isArray(d.spaces) ? d.spaces : []);
        }
      } catch { /* depositsiz — göstərmə */ }
    })();
  }, [itemId]);

  const fmt = (v: number) => v.toFixed(v % 1 ? 2 : 0);
  const spaceDeposits = spaces.filter((s) => s.depositEnabled);

  if (deposit?.enabled) {
    const perLabel = deposit.per === "PERSON" ? "adam başı" : deposit.per === "TABLE" ? "masa başı" : "ümumi";
    return (
      <div className="rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-relaxed text-orange-900">
        <strong className="font-bold">Depozit tələbi:</strong> {fmt(deposit.amount)} AZN ({perLabel}).
        {deposit.note && <span className="mt-1 block text-xs text-orange-700">{deposit.note}</span>}
      </div>
    );
  }

  if (spaceDeposits.length > 0) {
    return (
      <div className="rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-relaxed text-orange-900">
        <strong className="font-bold">Depozit tələbi — masa və kabinetlər üzrə:</strong>
        <ul className="mt-1.5 space-y-1 text-xs text-orange-800">
          {spaceDeposits.map((s) => (
            <li key={s.label} className="flex flex-wrap items-baseline gap-1">
              <span className="font-semibold">{s.label}</span> — {fmt(s.depositAmount)} AZN depozit
              {s.zone && <span className="text-orange-600/80">({s.zone})</span>}
              {s.depositNote && <span className="text-orange-700/80">· {s.depositNote}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-[11px] text-orange-700">Bütün siyahı məkanın tam profil səhifəsindədir.</p>
      </div>
    );
  }

  return null;
}

export function AppOpenModal({
  open, onClose, itemId, itemType, title,
}: { open: boolean; onClose: () => void; itemId: string; itemType: "tour" | "venue"; title: string }) {
  const deepLink = `${BRAND.deepLinkScheme}://item/${itemId}`;
  const qrSrc = `/api/qr?data=${encodeURIComponent(deepLink)}&size=220`;
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
  }, []);

  return (
    <Modal open={open} onClose={onClose} title="Qoshul tətbiqində aç və yerini tut">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-slate-600">
          <strong className="text-slate-900">{title}</strong> — {itemType === "tour" ? "bu tura" : "bu məkana"} dərhal qoşulmaq üçün
          mobil tətbiqi açın.
        </p>

        <DepositNotice itemId={itemId} />

        {!isMobile && (
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5">
            {/* Ekranda avtomatik yaradılmış QR kod — telefon kamerası ilə oxudulduqda
                birbaşa həmin turun/məkanın tətbiq səhifəsini açır */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrSrc} width={220} height={220} alt="QR kod — tətbiqdə açmaq üçün telefon kamerası ilə oxudun" className="rounded-xl bg-white p-3 shadow-sm" />
            <p className="mt-3 text-center text-xs text-slate-500">
              Telefon kamerası ilə QR kodu oxudun — birbaşa tətbiqdə açılacaq.
            </p>
          </div>
        )}

        <div className="space-y-3">
          <a href={deepLink} className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800">
            Tətbiqdə aç
          </a>
          <p className="text-center text-[11px] text-slate-400">{deepLink}</p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-700">Tətbiqin yoxdur?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a href={BRAND.appStoreUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50">
              App Store
            </a>
            <a href={BRAND.playStoreUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50">
              Google Play
            </a>
          </div>
        </div>

        <p className="rounded-xl bg-blue-50 px-3 py-2.5 text-center text-xs text-blue-700">
          Rezervasiya və ödənişlər yalnız Qoshul mobil tətbiqi üzərindən həyata keçirilir.
        </p>
      </div>
    </Modal>
  );
}
