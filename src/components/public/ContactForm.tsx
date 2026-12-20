"use client";

// /faq səhifəsinin altındakı əlaqə forması. POST /api/media/contact — 100% Rust backend (qosul-media).
import { useState } from "react";
import { CircleCheck, Loader2, Send } from "lucide-react";

const SUBJECTS = [
  "Ümumi müraciət",
  "Texniki dəstək",
  "Partnyorluq (məkan / tur şirkəti)",
  "Abunəlik və ödənişlər",
  "Məxfilik / məlumat silinməsi tələbi",
] as const;

const inputCls =
  "w-full rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-inner transition focus:border-green-500/60 focus:bg-white/90 focus:outline-none";

interface FormState {
  name: string;
  company: string;
  email: string;
  subject: string;
  message: string;
}

export function ContactForm() {
  const [form, setForm] = useState<FormState>({
    name: "",
    company: "",
    email: "",
    subject: SUBJECTS[0] as string,
    message: "",
  });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/media/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Göndərilmədi — bir azdan yenidən cəhd edin.");
      }
      setState("done");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Xəta baş verdi.");
    }
  }

  if (state === "done") {
    return (
      <div className="glass rounded-[2rem] p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-700 ring-1 ring-green-500/25">
          <CircleCheck size={26} aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight text-slate-900">
          Müraciətiniz qəbul edildi
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
          Təşəkkür edirik, {form.name.split(" ")[0]}! Dəstək komandamız müraciətinizi 1 iş günü ərzində{" "}
          <strong className="font-semibold text-slate-700">{form.email}</strong> ünvanına cavabla qaytaracaq.
        </p>
        <button
          type="button"
          onClick={() => {
            setForm({ name: "", company: "", email: "", subject: SUBJECTS[0], message: "" });
            setState("idle");
          }}
          className="btn-glass mt-6 rounded-full px-6 py-2.5 text-sm font-semibold text-slate-700"
        >
          Yeni müraciət göndər
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="glass rounded-[2rem] p-7 sm:p-8">
      <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900">Bizə yazın</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
        Formu doldurun — müraciət Qoshul dəstək komandasına birbaşa çatır.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">
            Ad, soyad <span className="text-red-600">*</span>
          </span>
          <input
            required
            minLength={2}
            maxLength={120}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Aydın Məmmədov"
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Şirkət</span>
          <input
            maxLength={160}
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder="Şirkət adı (istəyə bağlı)"
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">
            E-poçt <span className="text-red-600">*</span>
          </span>
          <input
            required
            type="email"
            maxLength={160}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="siz@sirket.az"
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Mövzu</span>
          <select
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className={inputCls}
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">
          Mesaj <span className="text-red-600">*</span>
        </span>
        <textarea
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Müraciətinizi yazın — nə ilə bağlı, hansı partnyor hesabı / paket (varsa)..."
          className={`${inputCls} resize-y`}
        />
      </label>

      {error && (
        <p className="mt-3 rounded-2xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-500/20">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="btn-liquid sheen relative mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {state === "sending" ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden />
            Göndərilir...
          </>
        ) : (
          <>
            <Send size={16} aria-hidden />
            Müraciəti göndər
          </>
        )}
      </button>
    </form>
  );
}
