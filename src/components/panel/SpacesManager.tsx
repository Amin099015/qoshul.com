"use client";

// Kabinetlər və Masalar — fərdi idarəetmə (Məkan & Masa, /panel/mekan)
// Hər masa və hər kabinet ayrıca əlavə/redaktə/silinir; statusu dəyişdirilir
// (Boş / Rezerv olunub / Dolu / Müvəqqəti bağlı) və FƏRDİ depozit tələbi qoyulur
// (açar + AZN + şərt qeydi — məs. "VIP Kabinet #1 — 50 AZN depozit").
// Zone üzrə layout grid (plan görünüşü) mövqeyi (row/col) idarə olunur.
// Backend: Rust /api/media/spaces* (demo rejimdə ilk girişdə nümunə plan avtomatik yaranır).
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Armchair,
  Coins,
  LayoutGrid,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { Alert, Badge, Button, inputCls, Modal } from "@/components/ui/kit";

export interface SpaceItem {
  id: string;
  kind: string; // TABLE | CABINET
  label: string;
  zone: string;
  row: number;
  col: number;
  seats: number;
  status: string; // FREE | RESERVED | OCCUPIED | CLOSED
  depositEnabled: boolean;
  depositAmount: number;
  depositNote: string;
}

export const SPACE_STATUSES: Record<string, string> = {
  FREE: "Boş",
  RESERVED: "Rezerv olunub",
  OCCUPIED: "Dolu",
  CLOSED: "Müvəqqəti bağlı",
};

const STATUS_STYLES: Record<string, string> = {
  FREE: "bg-green-100 text-green-800 ring-1 ring-green-300",
  RESERVED: "bg-amber-100 text-amber-800 ring-1 ring-amber-300",
  OCCUPIED: "bg-orange-100 text-orange-800 ring-1 ring-orange-300",
  CLOSED: "bg-slate-200 text-slate-600 ring-1 ring-slate-300",
};

const GRID_CELL: Record<string, string> = {
  FREE: "border-green-500 bg-green-50 text-green-800 hover:bg-green-100",
  RESERVED: "border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100",
  OCCUPIED: "border-orange-600 bg-orange-100 text-orange-800 hover:bg-orange-200",
  CLOSED: "border-slate-400 bg-slate-100 text-slate-500 hover:bg-slate-200",
};

const DEFAULT_ZONES = ["Əsas zal", "Terrassa", "Açıq hava", "VIP kabinetlər"];

// Kart üzərindən fərdi depozit məbləği/qeydi — blur və ya Enter ilə saxlanır.
function DepositInlineFields({
  space,
  disabled,
  onSave,
}: {
  space: SpaceItem;
  disabled: boolean;
  onSave: (patch: Partial<SpaceItem>) => void;
}) {
  const [amount, setAmount] = useState(String(space.depositAmount || ""));
  const [note, setNote] = useState(space.depositNote || "");

  useEffect(() => { setAmount(String(space.depositAmount || "")); }, [space.depositAmount]);
  useEffect(() => { setNote(space.depositNote || ""); }, [space.depositNote]);

  function commitAmount() {
    const v = parseFloat(amount);
    if (!Number.isFinite(v) || v < 0) { setAmount(String(space.depositAmount || "")); return; }
    if (v === space.depositAmount) return;
    onSave({ depositAmount: v });
  }

  function commitNote() {
    if (note === space.depositNote) return;
    onSave({ depositNote: note.trim() });
  }

  return (
    <div className="mt-2 grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2">
      <label className="block">
        <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-slate-400">Məbləğ (AZN)</span>
        <input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          disabled={disabled}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onBlur={commitAmount}
          onKeyDown={(e) => { if (e.key === "Enter") { e.currentTarget.blur(); } }}
          className={`${inputCls} py-1.5 text-xs`}
          aria-label={`${space.label} depozit məbləği (AZN)`}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[9px] font-bold uppercase tracking-wide text-slate-400">Şərt qeydi</span>
        <input
          disabled={disabled}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={commitNote}
          onKeyDown={(e) => { if (e.key === "Enter") { e.currentTarget.blur(); } }}
          placeholder="məs. Ləğv olunmur"
          maxLength={200}
          className={`${inputCls} py-1.5 text-xs`}
          aria-label={`${space.label} depozit şərti`}
        />
      </label>
    </div>
  );
}


const emptyDraft = {
  kind: "TABLE",
  label: "",
  zone: "Əsas zal",
  row: 1,
  col: 1,
  seats: 4,
  status: "FREE",
  depositEnabled: false,
  depositAmount: 0,
  depositNote: "",
};

export function SpacesManager() {
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [modal, setModal] = useState<{ mode: "create" | "edit"; id?: string } | null>(null);
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/media/spaces", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json().catch(() => null);
    setSpaces(Array.isArray(d?.spaces) ? d.spaces : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  const zones = useMemo(() => {
    const seen: string[] = [];
    for (const s of spaces) if (!seen.includes(s.zone)) seen.push(s.zone);
    return seen;
  }, [spaces]);

  const zoneOptions = useMemo(() => {
    const set = new Set<string>([...DEFAULT_ZONES, ...zones]);
    return Array.from(set);
  }, [zones]);

  function openCreate() {
    setDraft({ ...emptyDraft, zone: zoneOptions[0] ?? "Əsas zal", row: 1, col: 1 });
    setFormError("");
    setModal({ mode: "create" });
  }

  function openEdit(s: SpaceItem) {
    setDraft({
      kind: s.kind,
      label: s.label,
      zone: s.zone,
      row: s.row,
      col: s.col,
      seats: s.seats,
      status: s.status,
      depositEnabled: s.depositEnabled,
      depositAmount: s.depositAmount,
      depositNote: s.depositNote,
    });
    setFormError("");
    setModal({ mode: "edit", id: s.id });
  }

  async function save() {
    if (!modal) return;
    setFormError("");
    if (draft.label.trim().length < 2) { setFormError("Adı yazın (məs. «Masa #4», «VIP Kabinet #1»)."); return; }
    if (draft.depositEnabled && !(Number(draft.depositAmount) > 0)) { setFormError("Depozit aktivdirsə məbləğ 0-dan böyük olmalıdır."); return; }
    setBusy(true);
    try {
      const body = {
        kind: draft.kind,
        label: draft.label.trim(),
        zone: draft.zone.trim() || "Əsas zal",
        row: Number(draft.row) || 1,
        col: Number(draft.col) || 1,
        seats: Number(draft.seats) || 4,
        status: draft.status,
        depositEnabled: draft.depositEnabled,
        depositAmount: Number(draft.depositAmount) || 0,
        depositNote: draft.depositNote.trim(),
      };
      const res = modal.mode === "create"
        ? await fetch("/api/media/spaces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch(`/api/media/spaces/${modal.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setFormError(d.error ?? "Saxlanılmadı."); return; }
      setModal(null);
      setMsg({ ok: true, text: modal.mode === "create" ? "Masa/kabinet əlavə edildi — ictimai profildə görünür." : "Dəyişiklik saxlanıldı." });
      load();
    } finally {
      setBusy(false);
    }
  }

  async function patchSpace(id: string, patch: Partial<SpaceItem>) {
    setBusy(true);
    try {
      const current = spaces.find((s) => s.id === id);
      if (!current) return;
      const body = {
        kind: patch.kind ?? current.kind,
        label: patch.label ?? current.label,
        zone: patch.zone ?? current.zone,
        row: patch.row ?? current.row,
        col: patch.col ?? current.col,
        seats: patch.seats ?? current.seats,
        status: patch.status ?? current.status,
        depositEnabled: patch.depositEnabled ?? current.depositEnabled,
        depositAmount: patch.depositAmount ?? current.depositAmount,
        depositNote: patch.depositNote ?? current.depositNote,
      };
      const res = await fetch(`/api/media/spaces/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Saxlanılmadı." }); return; }
      setMsg({ ok: true, text: "Dərhal tətbiqə və ictimai profildə yansıdıldı." });
      load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/media/spaces/${id}`, { method: "DELETE" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Silinmədi." }); return; }
      setMsg({ ok: true, text: "Masa/kabinet silindi." });
      load();
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />;

  const tables = spaces.filter((s) => s.kind === "TABLE").length;
  const cabinets = spaces.filter((s) => s.kind === "CABINET").length;
  const withDeposit = spaces.filter((s) => s.depositEnabled).length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/25">
            <LayoutGrid size={20} aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Kabinetlər və Masalar</h2>
            <p className="text-xs text-slate-500">
              Hər masa və kabinet ayrıca idarə olunur — status, fərdi depozit və plandakı mövqe.
            </p>
          </div>
        </div>
        <Button variant="orange" size="sm" onClick={openCreate}>
          <Plus size={15} aria-hidden /> Masa / Kabinet əlavə et
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="green">{tables} masa</Badge>
        <Badge tone="orange">{cabinets} kabinet</Badge>
        <Badge tone="slate">{withDeposit} depozitli</Badge>
      </div>

      {msg && <div className="mt-4"><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}

      {/* ---- Plan görünüşü: zonalar üzrə layout grid ---- */}
      <div className="mt-6">
        <h3 className="text-sm font-bold text-slate-900">Plan görünüşü (zonalar üzrə)</h3>
        <p className="mt-1 text-xs text-slate-400">Masaların və kabinetlərin yerləşmə sxemi — hücrəyə kliklə redaktə edin, mövqeyi «Sıra / Sütun» ilə dəyişin.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {zones.map((zone) => {
            const inZone = spaces.filter((s) => s.zone === zone);
            const maxRow = Math.max(1, ...inZone.map((s) => s.row));
            const maxCol = Math.max(1, ...inZone.map((s) => s.col));
            const cells: (SpaceItem | null)[] = Array.from({ length: maxRow * maxCol }, (_, i) => {
              const r = Math.floor(i / maxCol) + 1;
              const c = (i % maxCol) + 1;
              return inZone.find((s) => s.row === r && s.col === c) ?? null;
            });
            return (
              <div key={zone} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500">
                  {zone}
                  <span className="font-semibold text-slate-400">{inZone.length} yer</span>
                </p>
                <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: `repeat(${maxCol}, minmax(0, 1fr))` }}
                >
                  {cells.map((cell, i) => {
                    if (!cell) return <div key={`empty-${i}`} className="h-20 rounded-xl border border-dashed border-slate-200 bg-white/40" aria-hidden />;
                    const KindIcon = cell.kind === "CABINET" ? Armchair : UtensilsCrossed;
                    return (
                      <button
                        key={cell.id}
                        onClick={() => openEdit(cell)}
                        title={`${cell.label} — ${SPACE_STATUSES[cell.status] ?? cell.status}${cell.depositEnabled ? ` • ${cell.depositAmount.toFixed(cell.depositAmount % 1 ? 2 : 0)} AZN depozit` : " • depozitsiz"}`}
                        className={`flex h-20 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 text-center transition ${GRID_CELL[cell.status] ?? GRID_CELL.FREE}`}
                      >
                        <KindIcon size={16} aria-hidden />
                        <span className="w-full truncate text-[11px] font-bold leading-tight">{cell.label.replace("VIP ", "").replace("Masa #", "M")}</span>
                        <span className="flex items-center gap-0.5 text-[9px] font-semibold">
                          {cell.depositEnabled ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-orange-700">
                              <Coins size={9} aria-hidden /> {cell.depositAmount.toFixed(cell.depositAmount % 1 ? 2 : 0)} AZN
                            </span>
                          ) : (
                            <span className="text-slate-400">{SPACE_STATUSES[cell.status] ?? cell.status}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        {/* Legend */}
        <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-500">
          {Object.entries(SPACE_STATUSES).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded border ${GRID_CELL[k]}`} aria-hidden /> {v}
            </span>
          ))}
        </div>
      </div>

      {/* ---- Siyahı: hər masa/kabinet kartı ---- */}
      <div className="mt-6">
        <h3 className="text-sm font-bold text-slate-900">Siyahı — fərdi idarəetmə</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {spaces.map((s) => (
            <div key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.kind === "CABINET" ? "bg-orange-100 text-orange-600" : "bg-green-100 text-green-700"}`}>
                    {s.kind === "CABINET" ? <Armchair size={16} aria-hidden /> : <UtensilsCrossed size={16} aria-hidden />}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{s.label}</p>
                    <p className="text-[11px] text-slate-400">{s.zone} • {s.seats} nəfərlik</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(s)} disabled={busy} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Redaktə et">
                    <Pencil size={14} aria-hidden />
                  </button>
                  <button onClick={() => remove(s.id)} disabled={busy} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Sil">
                    <Trash2 size={14} aria-hidden />
                  </button>
                </div>
              </div>

              {/* Fərdi depozit göstəricisi */}
              <p className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${s.depositEnabled ? "bg-orange-50 text-orange-700 ring-1 ring-orange-200" : "bg-slate-50 text-slate-400"}`}>
                <Coins size={11} aria-hidden />
                {s.depositEnabled ? `${s.label} — ${s.depositAmount.toFixed(s.depositAmount % 1 ? 2 : 0)} AZN depozit` : "depozitsiz"}
              </p>
              {s.depositEnabled && s.depositNote && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{s.depositNote}</p>
              )}

              {/* Status — dərhal dəyişilir */}
              <label className="mt-3 block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Status</span>
                <select
                  className={`${inputCls} py-1.5 text-xs`}
                  value={s.status}
                  disabled={busy}
                  onChange={(e) => patchSpace(s.id, { status: e.target.value })}
                >
                  {Object.entries(SPACE_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>

              {/* Depozit açarı — sürətli */}
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <ShieldCheck size={12} className={s.depositEnabled ? "text-orange-500" : "text-slate-300"} aria-hidden />
                  Depozit tələbi
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={s.depositEnabled}
                  aria-label="Depozit tələbi açarı"
                  disabled={busy}
                  onClick={() => patchSpace(s.id, { depositEnabled: !s.depositEnabled, depositAmount: !s.depositEnabled && s.depositAmount <= 0 ? (s.kind === "CABINET" ? 50 : 20) : s.depositAmount })}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${s.depositEnabled ? "bg-orange-500" : "bg-slate-200"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${s.depositEnabled ? "translate-x-[1.4rem]" : "translate-x-1"}`} />
                </button>
              </div>
              {s.depositEnabled && (
                <DepositInlineFields space={s} disabled={busy} onSave={(patch) => patchSpace(s.id, patch)} />
              )}
              <div className={`mt-2 w-full rounded-lg px-2 py-1 text-center text-[10px] font-bold ${STATUS_STYLES[s.status] ?? ""}`}>
                {SPACE_STATUSES[s.status] ?? s.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ---- Əlavə / redaktə modalı ---- */}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.mode === "create" ? "Masa / Kabinet əlavə et" : "Redaktə et"}>
        {formError && <div className="mb-4"><Alert tone="error">{formError}</Alert></div>}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Növ</span>
              <select className={inputCls} value={draft.kind} onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value, seats: e.target.value === "CABINET" ? 8 : 4 }))}>
                <option value="TABLE">Masa</option>
                <option value="CABINET">Kabinet (VIP otağı)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Ad *</span>
              <input className={inputCls} placeholder="məs. Masa #4 və ya VIP Kabinet #1" value={draft.label} onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Zona</span>
            <input className={inputCls} list="zone-options" value={draft.zone} onChange={(e) => setDraft((d) => ({ ...d, zone: e.target.value }))} />
            <datalist id="zone-options">
              {zoneOptions.map((z) => <option key={z} value={z} />)}
            </datalist>
          </label>
          <div className="grid grid-cols-3 gap-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Sıra (plan)</span>
              <input type="number" min={1} max={50} className={inputCls} value={draft.row} onChange={(e) => setDraft((d) => ({ ...d, row: +e.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Sütun (plan)</span>
              <input type="number" min={1} max={50} className={inputCls} value={draft.col} onChange={(e) => setDraft((d) => ({ ...d, col: +e.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Tutum (nəfər)</span>
              <input type="number" min={1} max={200} className={inputCls} value={draft.seats} onChange={(e) => setDraft((d) => ({ ...d, seats: +e.target.value }))} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Status</span>
            <select className={inputCls} value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}>
              {Object.entries(SPACE_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>

          {/* Fərdi depozit */}
          <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <Coins size={15} className="text-orange-500" aria-hidden /> Depozit tələbi (bu {draft.kind === "CABINET" ? "kabinet" : "masa"} üçün)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={draft.depositEnabled}
                onClick={() => setDraft((d) => ({ ...d, depositEnabled: !d.depositEnabled }))}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${draft.depositEnabled ? "bg-orange-500" : "bg-slate-300"}`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${draft.depositEnabled ? "translate-x-[1.65rem]" : "translate-x-1"}`} />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Məbləğ (AZN)</span>
                <input type="number" min={0} step="0.01" className={inputCls} placeholder="məs. 50" value={draft.depositAmount || ""} disabled={!draft.depositEnabled} onChange={(e) => setDraft((d) => ({ ...d, depositAmount: parseFloat(e.target.value) || 0 }))} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Şərt qeydi</span>
                <input className={inputCls} placeholder="məs. Önödənişsiz ləğv olunmur" value={draft.depositNote} disabled={!draft.depositEnabled} onChange={(e) => setDraft((d) => ({ ...d, depositNote: e.target.value }))} />
              </label>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Məs.: «VIP Kabinet #1 — 50 AZN depozit», «Masa #4 — depozitsiz». Müştəri tətbiqdə rezervasiya edərkən aydın görünür.
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModal(null)}>Ləğv et</Button>
            <Button variant="orange" loading={busy} onClick={save}>
              <ShieldCheck size={15} aria-hidden /> Saxla
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
