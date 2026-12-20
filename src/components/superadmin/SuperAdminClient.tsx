"use client";

// SUPER ADMİN PANELİ — Qoshul daxili komandası üçün (Bölmə 8)
const LOCATION_LABELS: Record<string, string> = {
  INDOOR: "Qapalı məkan",
  OUTDOOR: "Açıq hava",
  BOTH: "Hər ikisi",
  SEASONAL: "Mövsümi",
};
// Müraciət növbəsi → detallı yoxlama → Təsdiq/QSL kod göndər | Rədd
// + Partnyor siyahısı (Suspend/Aktivləşdir) + Paket idarəetməsi + Audit jurnalı + Outbox
import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Building2,
  CalendarPlus,
  Check,
  Coins,
  Inbox,
  Mail,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { Tabs, Button, Alert, inputCls, Badge, StatusBadge, Modal } from "@/components/ui/kit";
import { QosulLogo } from "@/components/ui/Logo";
import { STATUS_LABELS } from "@/lib/constants";
import { fmtAzn, fmtDateTime, fmtTimeAgo } from "@/lib/utils";

interface AppRow {
  id: string; appNumber: string; type: string; businessName: string; phone: string; email: string;
  category: string | null; subcategory: string | null; locationType: string | null; tableCount: number | null;
  lat: number | null; lng: number | null; addressText: string;
  capacity: number | null; areaSqm: number | null; openTime: string | null; closeTime: string | null;
  amenities: string[]; fleetDescription: string | null; photos: string[];
  status: string; rejectReason: string | null; createdAt: string;
  codeExpiresAt: string | null; codeUsed: boolean;
  codePending?: boolean; // yükləmə vaxtında hesablanır (render təmizliyi)
}
interface PartnerRow {
  id: string; name: string; type: string; status: string; verified: boolean; createdAt: string; activeListings: number;
  plan: string; planCode: string | null; planPerLead: number | null; planEndsAt: string | null; daysLeft: number | null;
  ownerEmail: string | null; pendingPlan: string | null; pendingAmount: number | null; pendingReceipt: string | null; pendingPaymentId: string | null;
}
interface AuditRow { id: string; actorEmail: string; action: string; entityType: string; entityId: string | null; metadata: Record<string, unknown> | null; createdAt: string }
interface OutboxRow { id: string; to: string; subject: string; kind: string; preview: string; body: string; sentAt: string }
interface PlanRow {
  code: string; name: string; monthlyPrice: number; perLeadQapik: number;
  popular: boolean; tag: string | null; features: string[]; audience?: string;
}

export function SuperAdminClient({ adminName }: { adminName: string }) {
  const [tab, setTab] = useState("queue");
  const [apps, setApps] = useState<AppRow[]>([]);
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [typeFilter, setTypeFilter] = useState("");
  const [detail, setDetail] = useState<AppRow | null>(null);
  const [approveResult, setApproveResult] = useState<{ code: string; email: string } | null>(null);
  const [rejectFor, setRejectFor] = useState<AppRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [outboxDetail, setOutboxDetail] = useState<OutboxRow | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (tab === "queue") {
      if (statusFilter) p.set("status", statusFilter);
      if (typeFilter) p.set("type", typeFilter);
      const res = await fetch(`/api/super/applications?${p}`, { cache: "no-store" });
      if (res.status === 403) { window.location.href = "/giris"; return; }
      const rows: AppRow[] = (await res.json()).map((a: AppRow) => ({
        ...a,
        // Təmizlik qaydası: render-də impure çağırış olmasın — yükləmə vaxtında hesabla
        codePending: a.status === "APPROVED" && !a.codeUsed && !!a.codeExpiresAt && new Date(a.codeExpiresAt).getTime() > Date.now(),
      }));
      setApps(rows);
    } else if (tab === "partners") {
      const res = await fetch("/api/super/partners", { cache: "no-store" });
      setPartners(await res.json());
    } else if (tab === "audit") {
      const res = await fetch("/api/super/audit", { cache: "no-store" });
      setAudit(await res.json());
    } else if (tab === "outbox") {
      const res = await fetch("/api/super/outbox", { cache: "no-store" });
      setOutbox(await res.json());
    } else if (tab === "plans") {
      const res = await fetch("/api/public/pricing", { cache: "no-store" });
      const d = await res.json();
      setPlans([...(d.venue ?? []), ...(d.tour ?? [])]);
    }
  }, [tab, statusFilter, typeFilter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  async function approve(a: AppRow) {
    setBusy(true);
    const res = await fetch(`/api/super/applications/${a.id}/approve`, { method: "POST" });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Təsdiq alınmadı." }); return; }
    setApproveResult({ code: d.code, email: a.email });
    setDetail(null);
    load();
  }

  async function reject() {
    if (!rejectFor) return;
    setBusy(true);
    const res = await fetch(`/api/super/applications/${rejectFor.id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: rejectReason.trim() || undefined }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Rədd edilə bilmədi." }); return; }
    setRejectFor(null);
    setRejectReason("");
    setDetail(null);
    setMsg({ ok: true, text: d.message ?? "Müraciət rədd edildi və e-poçt göndərildi." });
    load();
  }

  async function partnerAction(p: PartnerRow, action: "confirm" | "reminder" | "block" | "unblock") {
    setBusy(true);
    const res = await fetch(`/api/super/partners/${p.id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ ok: false, text: d.error ?? "Əməliyyat alınmadı." }); return; }
    const text =
      action === "confirm"
        ? d.mode === "pending"
          ? `Çek təsdiqləndi — ${p.name} 30 gün aktivləşdi.`
          : `${p.name} üçün +30 gün əlavə edildi.`
        : action === "reminder"
          ? d.message ?? "Yeniləmə e-poçtu göndərildi."
          : action === "block"
            ? `${p.name} paneli bloklandı.`
            : `${p.name} paneli yenidən açıldı.`;
    setMsg({ ok: true, text });
    load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/giris";
  }

  const pendingCount = apps.filter((a) => a.status === "PENDING").length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Üst panel */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="rounded-xl ring-1 ring-slate-200 p-0.5"><QosulLogo size={34} /></span>
            <div>
              <span className="font-display text-lg font-extrabold text-slate-900">Qoshul</span>
              <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">Super Admin</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-semibold text-slate-500 sm:block">{adminName}</span>
            <Button variant="secondary" size="sm" onClick={logout}>Çıxış</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        {msg && <div className="mb-4"><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}

        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "queue", label: `Müraciətlər${pendingCount > 0 ? ` (${pendingCount})` : ""}`, icon: <Inbox size={16} aria-hidden /> },
            { id: "partners", label: "Partnyorlar", icon: <Building2 size={16} aria-hidden /> },
            { id: "plans", label: "Paketlər", icon: <Coins size={16} aria-hidden /> },
            { id: "audit", label: "Audit jurnalı", icon: <Receipt size={16} aria-hidden /> },
            { id: "outbox", label: "E-poçt outbox", icon: <Mail size={16} aria-hidden /> },
          ]}
        />

        {/* 1. MÜRACİƏT NÖVBƏSİ */}
        {tab === "queue" && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap gap-3">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputCls} max-w-[190px]`}>
                <option value="">Bütün statuslar</option>
                <option value="PENDING">Təsdiq gözləyir</option>
                <option value="APPROVED">Təsdiqlənib</option>
                <option value="REJECTED">Rədd edilib</option>
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={`${inputCls} max-w-[170px]`}>
                <option value="">Məkan + Tur</option>
                <option value="VENUE">Məkanlar</option>
                <option value="TOUR">Tur şirkətləri</option>
              </select>
            </div>

            {apps.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">Bu filtrə uyğun müraciət yoxdur.</div>
            ) : (
              <div className="space-y-3">
                {apps.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-400">{a.appNumber}</span>
                        <h3 className="text-base font-bold text-slate-900">{a.businessName}</h3>
                        <Badge tone={a.type === "VENUE" ? "blue" : "orange"}>{a.type === "VENUE" ? "Məkan" : "Tur şirkəti"}</Badge>
                        <StatusBadge status={a.status} label={STATUS_LABELS[a.status] ?? a.status} />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">{a.category}{a.subcategory ? ` › ${a.subcategory}` : ""} • {a.email} • {a.phone}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{a.addressText} • {fmtTimeAgo(a.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setDetail(a)}>Detallı bax</Button>
                      {a.status === "PENDING" && (
                        <>
                          <Button variant="primary" size="sm" loading={busy} onClick={() => approve(a)}>Təsdiqlə və Kod Göndər</Button>
                          <Button variant="danger" size="sm" onClick={() => { setRejectFor(a); setRejectReason(""); }}>Rədd Et</Button>
                        </>
                      )}
                      {a.codePending && (
                        <Badge tone="yellow">Kod gözləyir</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. PARTNYORLAR — manual +30 gün, xatırlatma, blok */}
        {tab === "partners" && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-500">
                    <th className="px-4 py-3">Biznes</th><th className="px-4 py-3">Növ</th><th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Paket</th><th className="px-4 py-3">Bitmə</th><th className="px-4 py-3">Gözləyən çek</th>
                    <th className="px-4 py-3 text-right">Əməliyyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partners.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">Partnyor yoxdur.</td></tr>
                  ) : partners.map((p) => (
                    <tr key={p.id} className="align-top hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{p.name}</p>
                        <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-400">{p.ownerEmail ?? "—"}</p>
                      </td>
                      <td className="px-4 py-3"><Badge tone={p.type === "VENUE" ? "blue" : "orange"}>{p.type === "VENUE" ? "Məkan" : "Tur"}</Badge></td>
                      <td className="px-4 py-3"><StatusBadge status={p.status} label={STATUS_LABELS[p.status] ?? p.status} /></td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{p.plan}</p>
                        {p.planPerLead !== null && <p className="text-[11px] text-slate-400">+{p.planPerLead} qəpik</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {p.planEndsAt ? (
                          <>
                            {new Date(p.planEndsAt).toLocaleDateString("az")}
                            {p.daysLeft !== null && <span className="ml-1 rounded-full bg-green-50 px-1.5 py-0.5 text-[10px] font-bold text-green-700">{p.daysLeft} gün</span>}
                          </>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {p.pendingPlan ? (
                          <Badge tone="orange">{p.pendingPlan} • {fmtAzn(p.pendingAmount ?? 0)}</Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button variant="primary" size="sm" loading={busy} onClick={() => partnerAction(p, "confirm")}>
                            <CalendarPlus size={13} aria-hidden /> +30 gün / Çeki təsdiqlə
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => partnerAction(p, "reminder")}>
                            <Mail size={13} aria-hidden /> Yeniləmə e-poçtu
                          </Button>
                          {p.status === "SUSPENDED" ? (
                            <Button variant="primary" size="sm" onClick={() => partnerAction(p, "unblock")}>
                              <ShieldCheck size={13} aria-hidden /> Yenidən aç
                            </Button>
                          ) : (
                            <Button variant="danger" size="sm" onClick={() => partnerAction(p, "block")}>
                              <Ban size={13} aria-hidden /> Paneli dayandır (Blokla)
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PAKETLƏR — yalnız oxunuş, Rust pricing_plans */}
        {tab === "plans" && (
          <div className="mt-5 space-y-4">
            <Alert tone="info">Qiymətlər Rust <code className="rounded bg-white/70 px-1 py-0.5">pricing_plans</code> konfiqurasiyasından oxunur — /qiymetler, /panel/abunelik, /muqavile və FAQ-da eyni rəqəmlər göstərilir.</Alert>
            <div className="grid gap-4 lg:grid-cols-3">
              {plans.map((p) => (
                <div key={p.code} className={`rounded-2xl border p-6 shadow-sm ${p.popular ? "border-orange-500 ring-2 ring-orange-500/30" : "border-slate-200"} bg-white`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{p.name}</h3>
                      {p.audience && <p className="mt-0.5 text-[11px] text-slate-400">{p.audience}</p>}
                    </div>
                    {p.tag && <Badge tone="orange">{p.tag}</Badge>}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-slate-900">{p.monthlyPrice} AZN</span>
                    <span className="text-xs font-medium text-slate-400">/ 30 gün</span>
                  </div>
                  <span className="mt-2 inline-flex w-fit rounded-full bg-green-500/10 px-3 py-1 text-[11px] font-bold text-green-700 ring-1 ring-green-500/20">
                    + {p.perLeadQapik} qəpik / yönləndirilən müştəri
                  </span>
                  <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
                    {p.features.slice(0, 4).map((f) => <li key={f} className="flex gap-1.5"><Check size={12} strokeWidth={3} className="mt-0.5 shrink-0 text-green-700" aria-hidden />{f}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. AUDİT JURNALI */}
        {tab === "audit" && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">Dəyişdirilməz tarixçə — kim, nə vaxt, nə etdi</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-500">
                    <th className="px-4 py-3">Vaxt</th><th className="px-4 py-3">İcraçı</th><th className="px-4 py-3">Əməliyyat</th><th className="px-4 py-3">Obyekt</th><th className="px-4 py-3">Meta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {audit.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">Jurnal boşdur.</td></tr>
                  ) : audit.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{new Date(l.createdAt).toLocaleString("az")}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">{l.actorEmail}</td>
                      <td className="px-4 py-3"><span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] font-bold text-slate-700">{l.action}</span></td>
                      <td className="px-4 py-3 text-xs text-slate-500">{l.entityType}</td>
                      <td className="px-4 py-3 max-w-[220px] truncate text-[11px] text-slate-400">{l.metadata ? JSON.stringify(l.metadata) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. E-POÇT OUTBOX */}
        {tab === "outbox" && (
          <div className="mt-5 space-y-3">
            <Alert tone="info">Sandbox mühitində SMTP yoxdur — bütün e-poçtlar bu outbox-da saxlanılır və şablonların tam mətni baxıla bilir. Produksiyada SMTP adapteri bura qoşulur.</Alert>
            {outbox.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">Göndərilmiş e-poçt yoxdur.</div>
            ) : outbox.map((o) => (
              <button key={o.id} onClick={() => setOutboxDetail(o)} className="flex w-full flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-slate-300">
                <Badge tone={o.kind === "APPROVED" ? "green" : o.kind === "REJECTED" ? "red" : "blue"}>
                  {o.kind === "APPROVED" ? "Təsdiq" : o.kind === "REJECTED" ? "Rədd" : o.kind === "NEW_APPLICATION" ? "Yeni müraciət" : "Məlumat"}
                </Badge>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">{o.subject}</span>
                  <span className="block truncate text-xs text-slate-400">→ {o.to}</span>
                </span>
                <span className="text-xs text-slate-400">{fmtTimeAgo(o.sentAt)}</span>
              </button>
            ))}
          </div>
        )}
      </main>

      {/* DETALLI YOXLAMA MODALI — Bölmə 8.2: bütün məlumatlar, xəritə pini, 6 şəkil */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Müraciət ${detail?.appNumber} — ${detail?.businessName}`} wide>
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Detail label="Növ" value={detail.type === "VENUE" ? "Məkan" : "Tur şirkəti"} />
              <Detail label="Status" value={STATUS_LABELS[detail.status] ?? detail.status} />
              <Detail label="Kateqoriya" value={`${detail.category ?? "—"}${detail.subcategory ? ` › ${detail.subcategory}` : ""}`} />
              <Detail label="E-poçt" value={detail.email} />
              <Detail label="Telefon" value={detail.phone} />
              <Detail label="Tarix" value={fmtDateTime(detail.createdAt)} />
              {detail.type === "VENUE" ? (
                <>
                  <Detail label="Yerləşmə növü" value={LOCATION_LABELS[detail.locationType ?? ""] ?? detail.locationType ?? "—"} />
                  <Detail label="Masa sayı" value={detail.tableCount ? String(detail.tableCount) : "—"} />
                  <Detail label="Tutum" value={detail.capacity ? `${detail.capacity} nəfər` : "—"} />
                  <Detail label="Sahə" value={detail.areaSqm ? `${detail.areaSqm} m²` : "—"} />
                  <Detail label="İş saatları" value={detail.openTime && detail.closeTime ? `${detail.openTime} – ${detail.closeTime}` : "—"} />
                </>
              ) : (
                <Detail label="Park / nəqliyyat" value={detail.fleetDescription ?? "—"} />
              )}
              <Detail label="Ünvan" value={detail.addressText} />
              <Detail label="Koordinat" value={detail.lat ? `${detail.lat.toFixed(5)}, ${detail.lng?.toFixed(5)}` : "—"} />
            </div>

            {/* Xəritə pini */}
            {detail.lat !== null && detail.lng !== null && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <iframe
                  title="Müraciət xəritəsi"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${detail.lng - 0.008}%2C${detail.lat - 0.005}%2C${detail.lng + 0.008}%2C${detail.lat + 0.005}&layer=mapnik&marker=${detail.lat}%2C${detail.lng}`}
                  className="h-56 w-full"
                  loading="lazy"
                />
              </div>
            )}

            {/* Xüsusiyyətlər */}
            {detail.amenities.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detail.amenities.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-800"><Check size={11} strokeWidth={3} aria-hidden /> {a}</span>
                ))}
              </div>
            )}

            {/* 6 şəkil */}
            {detail.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5">
                {detail.photos.map((p, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={p} alt={`Şəkil ${i + 1}`} className="h-28 w-full rounded-xl border border-slate-200 object-cover" />
                ))}
              </div>
            )}

            {detail.status === "PENDING" && (
              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
                <Button variant="danger" onClick={() => { setRejectFor(detail); setDetail(null); }}>Rədd Et</Button>
                <Button variant="primary" loading={busy} onClick={() => approve(detail)}>Təsdiqlə və Kod Göndər</Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* TƏSDİQ KODU MODALI — kodu kopyalamaq olar (bazada yalnız hash saxlanılır) */}
      <Modal open={!!approveResult} onClose={() => setApproveResult(null)} title="Təsdiq kodu yaradıldı və göndərildi">
        {approveResult && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">Kod <strong>{approveResult.email}</strong> ünvanına e-poçtla göndərildi (outbox-da görünür):</p>
            <div className="flex items-center justify-center gap-3 rounded-xl bg-green-50 p-4">
              <span className="font-mono text-2xl font-extrabold tracking-widest text-green-800">{approveResult.code}</span>
              <button
                onClick={() => { navigator.clipboard?.writeText(approveResult.code); setMsg({ ok: true, text: "Kod kopyalandı." }); }}
                className="rounded-lg border border-green-600 px-3 py-1.5 text-xs font-bold text-green-700 hover:bg-green-100"
              >
                Kopyala
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Kod 72 saat ərzində keçərlidir, tək istifadəlikdir və bazada yalnız SHA-256 hash şəklində saxlanılır.
            </p>
          </div>
        )}
      </Modal>

      {/* RƏDD MODALI */}
      <Modal open={!!rejectFor} onClose={() => setRejectFor(null)} title={`Rədd et — ${rejectFor?.businessName}`}>
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Rədd səbəbi (opsional, e-poçta əlavə olunur)</span>
            <textarea rows={3} className={inputCls} placeholder="məs. Hazırkı bölgə üzrə bu kateqoriyada partnyor qəbul etmirik..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
          </label>
          <p className="text-xs text-slate-400">Nəzakətli və peşəkar imtina e-poçtu göndərilir; admin panelə giriş icazəsi verilmir.</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRejectFor(null)}>Geri</Button>
            <Button variant="danger" loading={busy} onClick={reject}>Rədd et və e-poçt göndər</Button>
          </div>
        </div>
      </Modal>

      {/* OUTBOX DETALI */}
      <Modal open={!!outboxDetail} onClose={() => setOutboxDetail(null)} title={outboxDetail?.subject ?? ""} wide>
        {outboxDetail && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">→ {outboxDetail.to} • {fmtDateTime(outboxDetail.sentAt)}</p>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">{outboxDetail.body}</pre>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
      <p className="text-[11px] font-semibold text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}
