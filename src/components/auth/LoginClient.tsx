"use client";

// KODLA GİRİŞ — Bölmə 6.2: 2 tab + şifrə yaratma addımı
// Tab 1: 'Təsdiq kodum var (İlk giriş)' — e-poçt + QSL-XXXX-XX kod
// Tab 2: 'Partnyor girişi' — e-poçt + şifrə (Super Admin də buradan girir)
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LockOpen, Store, BusFront, FlaskConical } from "lucide-react";
import { Tabs, Alert, inputCls, Button } from "@/components/ui/kit";
import { QosulMascots } from "@/components/ui/Logo";
type Step = "login" | "set-password";

export function LoginClient() {
  const router = useRouter();
  const [tab, setTab] = useState<"code" | "login">("code");
  const [step, setStep] = useState<Step>("login");

  // Tab 1
  const [codeEmail, setCodeEmail] = useState("");
  const [code, setCode] = useState("");
  // Şifrə addımı
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // Tab 2
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");

  const [error, setError] = useState("");
  const [warn, setWarn] = useState("");
  const [busy, setBusy] = useState(false);
  const [okMsg, setOkMsg] = useState("");
  // Demo giriş — hansı demo hesabın düyməsi aktivdir (dövrə düşmədə)
  const [demoBusy, setDemoBusy] = useState<"venue" | "tour" | null>(null);

  // Seed-dən gələn demo hesablar — hələlik real partnyor olana qədər test girişi
  const DEMO_ACCOUNTS = [
    { id: "venue" as const, label: "Məkan partnyoru", name: "Nurgül Lounge", email: "info@nurgul.az", password: "NurgulLounge2026!", icon: <Store size={18} aria-hidden /> },
    { id: "tour" as const, label: "Tur partnyoru", name: "Xəzər Travel", email: "info@xezertravel.az", password: "XezerTravel2026!", icon: <BusFront size={18} aria-hidden /> },
  ];

  async function demoLogin(acc: (typeof DEMO_ACCOUNTS)[number]) {
    setError(""); setWarn(""); setOkMsg("");
    setDemoBusy(acc.id);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: acc.email, password: acc.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Demo giriş alınmadı — seed yenidən işə salınmalı ola bilər.");
        return;
      }
      router.push(data.redirect ?? "/panel");
      router.refresh();
    } catch {
      setError("Şəbəkə xətası — yenidən cəhd edin.");
    } finally {
      setDemoBusy(null);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setWarn(""); setOkMsg("");
    if (!codeEmail.trim() || !code.trim()) {
      setError("E-poçt və təsdiq kodu sahələrini doldurun.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: codeEmail.trim(), code: code.trim() }),
      });
      const data = await res.json();
      if (res.status === 429) {
        setError(data.error ?? "Giriş müvəqqəti bloklandı.");
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Kod yoxlanıla bilmədi.");
        if (data.remaining !== undefined && data.remaining <= 2) {
          setWarn(`Diqqət: daha ${data.remaining} səhv cəhd hüququnuz qalıb — sonrakı səhv 15 dəqiqəlik blok yaradır.`);
        }
        return;
      }
      setOkMsg("Kod təsdiqləndi — artıq daimi şifrənizi təyin edin.");
      setStep("set-password");
    } catch {
      setError("Şəbəkə xətası — yenidən cəhd edin.");
    } finally {
      setBusy(false);
    }
  }

  async function submitSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setWarn("");
    if (password.length < 8) { setError("Şifrə ən azı 8 simvol olmalıdır."); return; }
    if (password !== confirmPassword) { setError("Şifrələr üst-üstə düşmür."); return; }
    if (fullName.trim().length < 2) { setError("Ad və soyadınızı yazın."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword, fullName: fullName.trim(), phone: phone.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Şifrə təyin edilə bilmədi."); return; }
      router.push("/panel");
      router.refresh();
    } catch {
      setError("Şəbəkə xətası — yenidən cəhd edin.");
    } finally {
      setBusy(false);
    }
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setWarn(""); setOkMsg("");
    if (!email.trim() || !pwd) { setError("E-poçt və şifrəni daxil edin."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password: pwd }),
      });
      const data = await res.json();
      if (res.status === 429) { setError(data.error ?? "Giriş müvəqqəti bloklandı."); return; }
      if (!res.ok) {
        setError(data.error ?? "Giriş alınmadı.");
        if (data.remaining !== undefined && data.remaining <= 2) {
          setWarn(`Diqqət: daha ${data.remaining} səhv cəhd hüququnuz qalıb.`);
        }
        return;
      }
      router.push(data.redirect ?? "/panel");
      router.refresh();
    } catch {
      setError("Şəbəkə xətası — yenidən cəhd edin.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="glass-strong rounded-[1.75rem] p-8">
        {step === "login" ? (
          <>
            <div className="mb-6 text-center">
              <QosulMascots size={64} className="mb-3 justify-center" />
              <h1 className="text-2xl font-extrabold text-slate-900">
                {tab === "code" ? "Kodla giriş" : "Partnyor girişi"}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {tab === "code" ? "İlk aktivləşdirmə — təsdiq kodu ilə" : "Artıq aktivləşdirilmiş hesablar üçün"}
              </p>
            </div>

            {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}
            {warn && <div className="mb-4"><Alert tone="warning">{warn}</Alert></div>}
            {okMsg && <div className="mb-4"><Alert tone="success">{okMsg}</Alert></div>}

            <Tabs
              active={tab}
              onChange={(t) => { setTab(t as "code" | "login"); setError(""); setWarn(""); }}
              tabs={[
                { id: "code", label: "Təsdiq kodum var (İlk giriş)", icon: <KeyRound size={16} aria-hidden /> },
                { id: "login", label: "Partnyor girişi", icon: <LockOpen size={16} aria-hidden /> },
              ]}
            />

            {tab === "code" ? (
              <form onSubmit={verifyCode} className="mt-6 space-y-5">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">Müraciət zamanı yazdığınız e-poçt</span>
                  <input type="email" className={inputCls} placeholder="info@sirket.az" value={codeEmail} onChange={(e) => setCodeEmail(e.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">Təsdiq kodu</span>
                  <input className={`${inputCls} font-mono tracking-widest`} placeholder="məs. QSL-84K9-2M" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                  <span className="mt-1 block text-xs font-medium text-slate-500">Kod tək istifadəlikdir, e-poçta bağlıdır və 72 saat keçərlidir.</span>
                </label>
                <Button type="submit" full size="lg" loading={busy}>Təsdiqlə və paneli aç</Button>
              </form>
            ) : (
              <form onSubmit={login} className="mt-6 space-y-5">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">E-poçt</span>
                  <input type="email" className={inputCls} placeholder="info@sirket.az" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">Şifrə</span>
                  <input type="password" className={inputCls} placeholder="••••••••" value={pwd} onChange={(e) => setPwd(e.target.value)} />
                </label>
                <Button type="submit" full size="lg" loading={busy}>Daxil ol</Button>
                <p className="text-center text-xs font-medium text-slate-500">
                  Şifrəni unutmusunuzsa Qoshul komandası sizə sıfırlama kodu göndərənə qədər gözləyin.
                </p>
              </form>
            )}
          </>
        ) : (
          <>
            <div className="mb-6 text-center">
              <QosulMascots className="mb-2" />
              <h1 className="text-2xl font-extrabold text-slate-900">Şifrənizi təyin edin</h1>
              <p className="mt-1.5 text-sm text-slate-500">Kod təsdiqləndi — ilk girişdən sonra bu kod bağlanacaq (tək istifadəlikdir).</p>
            </div>

            {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}

            <form onSubmit={submitSetPassword} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">Ad və soyad</span>
                  <input className={inputCls} placeholder="Elnur Məmmədov" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">Telefon</span>
                  <input className={inputCls} placeholder="+994 50 000 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Şifrə</span>
                <input type="password" className={inputCls} placeholder="ən azı 8 simvol" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Şifrə təkrarı</span>
                <input type="password" className={inputCls} placeholder="şifrəni yenidən yazın" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </label>
              <Button type="submit" full size="lg" loading={busy}>Şifrəni təyin et və panelə keç</Button>
            </form>
          </>
        )}
      </div>

      {/* Demo giriş — partnyor panelini sınaq üçün vahid düymələr (məkan + tur) */}
      <div className="mt-5 glass-strong rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-center gap-2">
          <FlaskConical size={15} className="text-orange-500" aria-hidden />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Demo giriş — paneli sınaq üçün</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => demoLogin(acc)}
              disabled={demoBusy !== null || busy}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-all hover:border-green-600 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${acc.id === "venue" ? "bg-orange-100 text-orange-600" : "bg-green-100 text-green-700"}`}>
                {acc.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-slate-900">{acc.name}</span>
                <span className="block text-xs font-medium text-slate-500">{acc.label} • {demoBusy === acc.id ? "giriş edilir…" : "bir kliklə panelə gir"}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs font-medium text-slate-500">
          Demo hesablar seed məlumatlarıdır — real partnyor qeydiyyatı təsdiq kodu ilə aparılır.
        </p>
      </div>

      <div className="mt-3 glass-strong rounded-2xl px-4 py-3 text-center text-xs font-medium leading-relaxed text-slate-600">
        Təhlükəsizlik: 5 ardıcıl səhv kod cəhdindən sonra giriş 15 dəqiqəlik bloklanır.
        Kodlar bazada SHA-256 hash şəklində saxlanılır.
      </div>
    </div>
  );
}
