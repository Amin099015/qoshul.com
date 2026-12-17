"use client";

// Şirkət Profili & İşçilər — /panel/tenzimlemeler (Bölmə 7: Tənzimləmələr)
// İşçi (Staff) əlavə etmə, şifrə dəyişmə.
import { useCallback, useEffect, useState } from "react";
import { Button, Alert, inputCls, Badge } from "@/components/ui/kit";
import { fmtDate } from "@/lib/utils";

interface StaffRow { id: string; email: string; role: string; isActive: boolean; invitedAt: string }

export function SettingsClient({ partnerName, partnerType }: { partnerName: string; partnerType: string }) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("CHECKIN_STAFF");
  const [staffMsg, setStaffMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/partner/staff", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/giris"; return; }
    const d = await res.json();
    setStaff(Array.isArray(d) ? d : []);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function inviteStaff() {
    setStaffMsg(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newEmail)) {
      setStaffMsg({ ok: false, text: "Düzgün e-poçt ünvanı yazın." });
      return;
    }
    setBusy(true);
    const res = await fetch("/api/partner/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: newEmail.trim().toLowerCase(), role: newRole }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setStaffMsg({ ok: false, text: d.error ?? "İşçi əlavə edilə bilmədi." }); return; }
    setStaffMsg({ ok: true, text: d.message ?? "Dəvət göndərildi." });
    setNewEmail("");
    load();
  }

  async function removeStaff(id: string) {
    if (!confirm("Bu işçi silinsin?")) return;
    await fetch(`/api/partner/staff?id=${id}`, { method: "DELETE" });
    load();
  }

  async function changePassword() {
    setPwdMsg(null);
    if (pwd.next.length < 8) { setPwdMsg({ ok: false, text: "Yeni şifrə ən azı 8 simvol olmalıdır." }); return; }
    if (pwd.next !== pwd.confirm) { setPwdMsg({ ok: false, text: "Yeni şifrələr üst-üstə düşmür." }); return; }
    setBusy(true);
    const res = await fetch("/api/partner/settings/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwd.current, newPassword: pwd.next }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setPwdMsg({ ok: false, text: d.error ?? "Şifrə dəyişdirilə bilmədi." }); return; }
    setPwdMsg({ ok: true, text: d.message ?? "Şifrəniz yeniləndi." });
    setPwd({ current: "", next: "", confirm: "" });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Profil & Tənzimləmələr</h1>
        <p className="mt-1 text-sm text-slate-500">Şirkət profili, işçi (staff) hesabları və şifrə idarəetməsi.</p>
      </div>

      {/* Şirkət profili */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Şirkət profili</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Info label="Biznes adı" value={partnerName} />
          <Info label="Növ" value={partnerType === "TOUR" ? "Tur şirkəti" : "Məkan"} />
          <Info label="Təsdiq nişanı" value="✓ Qoşul tərəfindən təsdiqlənib" />
        </div>
      </div>

      {/* İşçilər */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">İşçi (Staff) hesabları</h2>
        <p className="mt-1 text-xs text-slate-500">Dəvət edilmiş işçi /giris-də e-poçtu ilə qoşulub şifrə yaradır. Check-in personalı yalnız rezervasiya oxuya bilir.</p>

        {staffMsg && <div className="mt-3"><Alert tone={staffMsg.ok ? "success" : "error"}>{staffMsg.text}</Alert></div>}

        <div className="mt-4 flex flex-wrap gap-3">
          <input className={`${inputCls} max-w-xs flex-1`} placeholder="isçi@sirket.az" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <select className={`${inputCls} max-w-[180px]`} value={newRole} onChange={(e) => setNewRole(e.target.value)}>
            <option value="CHECKIN_STAFF">Check-in işçisi</option>
            <option value="MANAGER">Menecer</option>
          </select>
          <Button loading={busy} onClick={inviteStaff}>İşçi dəvət et</Button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-500">
                <th className="px-4 py-2.5">E-poçt</th>
                <th className="px-4 py-2.5">Rol</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Dəvət tarixi</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">Hələ işçi əlavə edilməyib.</td></tr>
              ) : staff.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">{s.email}</td>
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

      {/* Şifrə dəyişmə */}
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Şifrəni dəyiş</h2>
        {pwdMsg && <div className="mt-3"><Alert tone={pwdMsg.ok ? "success" : "error"}>{pwdMsg.text}</Alert></div>}
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Hazırkı şifrə</span>
            <input type="password" className={inputCls} value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Yeni şifrə</span>
            <input type="password" className={inputCls} placeholder="ən azı 8 simvol" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Yeni şifrə (təkrar)</span>
            <input type="password" className={inputCls} value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
          </label>
          <Button loading={busy} onClick={changePassword}>Şifrəni yenilə</Button>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}
