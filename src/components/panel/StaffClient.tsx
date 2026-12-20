"use client";

// İşçilər — /panel/isciler
// Komanda/işçi əlavə etmə, rol və statusların idarəsi (ictimai vitrində görünmür).
import { useCallback, useEffect, useState } from "react";
import { Users, UserPlus } from "lucide-react";
import { Button, Alert, inputCls, Badge } from "@/components/ui/kit";
import { fmtDate } from "@/lib/utils";

interface StaffRow { id: string; email: string; role: string; isActive: boolean; fullName?: string | null; position?: string | null; photoUrl?: string | null; invitedAt: string }

export function StaffClient({ partnerName }: { partnerName: string }) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPosition, setNewPosition] = useState("");
  const [newRole, setNewRole] = useState("CHECKIN_STAFF");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/partner/staff", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    setStaff(Array.isArray(d) ? d : []);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  async function inviteStaff() {
    setMsg(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newEmail)) {
      setMsg({ ok: false, text: "Düzgün e-poçt ünvanı yazın." });
      return;
    }
    setBusy(true);
    const res = await fetch("/api/partner/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: newEmail.trim().toLowerCase(), role: newRole, fullName: newName.trim() || undefined, position: newPosition.trim() || undefined }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setMsg({ ok: false, text: d.error ?? "İşçi əlavə edilə bilmədi." }); return; }
    setMsg({ ok: true, text: d.message ?? "Dəvət göndərildi." });
    setNewEmail(""); setNewName(""); setNewPosition("");
    load();
  }

  async function removeStaff(id: string) {
    if (!confirm("Bu işçi silinsin?")) return;
    await fetch(`/api/partner/staff?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Users size={24} className="text-green-700" aria-hidden /> İşçilər
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {partnerName} komandası — işçi əlavə et, rolları və icazələri idarə et.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <UserPlus size={18} className="text-orange-600" aria-hidden /> Yeni işçi dəvət et
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Dəvət edilmiş işçi /giris-də e-poçtu ilə qoşulub şifrə yaradır. Hesablar yalnız daxili
          check-in və rezervasiya idarəetməsi üçündür — ictimai vitrində heç bir işçi məlumatı göstərilmir.
        </p>

        {msg && <div className="mt-3"><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input className={inputCls} placeholder="Ad Soyad (məs. Tural Əhmədov)" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <input className={inputCls} placeholder="Vəzifə (məs. Baş Bələdçi)" value={newPosition} onChange={(e) => setNewPosition(e.target.value)} />
          <input className={inputCls} placeholder="isçi@sirket.az" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <div className="flex gap-2">
            <select className={`${inputCls} flex-1`} value={newRole} onChange={(e) => setNewRole(e.target.value)}>
              <option value="CHECKIN_STAFF">Check-in işçisi</option>
              <option value="MANAGER">Menecer</option>
            </select>
            <Button loading={busy} onClick={inviteStaff}>Dəvət et</Button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">İşçi siyahısı</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-500">
                <th className="px-4 py-2.5">İşçi</th>
                <th className="px-4 py-2.5">E-poçt</th>
                <th className="px-4 py-2.5">Rol</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Dəvət tarixi</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">Hələ işçi əlavə edilməyib.</td></tr>
              ) : staff.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ${s.photoUrl ? "" : "bg-gradient-to-br from-green-600 to-emerald-400 text-xs font-bold text-white"}`}>
                        {s.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.photoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          (s.fullName ?? "?").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{s.fullName ?? "—"}</p>
                        {s.position && <p className="truncate text-xs text-green-700">{s.position}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{s.email}</td>
                  <td className="px-4 py-3"><Badge tone={s.role === "MANAGER" ? "blue" : "slate"}>{s.role === "MANAGER" ? "Menecer" : "Check-in işçisi"}</Badge></td>
                  <td className="px-4 py-3"><Badge tone={s.isActive ? "green" : "yellow"}>{s.isActive ? "Aktiv" : "Dəvət gözləyir"}</Badge></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{fmtDate(s.invitedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => removeStaff(s.id)} className="text-xs font-semibold text-red-600 hover:underline">Sil</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
