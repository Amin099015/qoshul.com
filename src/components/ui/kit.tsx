// UI kit — düymə, input, seçim, etiket, modal, tablar
"use client";

import { ReactNode } from "react";
import { X } from "lucide-react";

// --- Button ---
type BtnVariant = "primary" | "secondary" | "orange" | "outline" | "ghost" | "danger" | "orange-outline";
export function Button({
  children, variant = "primary", size = "md", type = "button", disabled, loading, onClick, className = "", full, form,
}: {
  children: ReactNode;
  variant?: BtnVariant;
  size?: "sm" | "md" | "lg";
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  className?: string;
  full?: boolean;
  form?: string;
}) {
  const variants: Record<BtnVariant, string> = {
    primary: "bg-green-700 hover:bg-green-800 text-white shadow-sm",
    secondary: "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200",
    orange: "bg-orange-500 hover:bg-orange-600 text-white shadow-sm",
    "orange-outline": "bg-white hover:bg-orange-50 text-orange-600 border-2 border-orange-500",
    outline: "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300",
    ghost: "bg-transparent hover:bg-slate-100 text-slate-600",
    danger: "bg-red-600 hover:bg-red-700 text-white",
  };
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3.5 text-base" };
  return (
    <button
      type={type}
      form={form}
      disabled={disabled || loading}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${full ? "w-full" : ""} ${className}`}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </button>
  );
}

// --- Input ---
export function Input({
  label, hint, error, required, children,
}: { label: string; hint?: string; error?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline gap-1 text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-600 focus:outline-none";

// --- Badge / Etiket ---
export function Badge({
  children, tone = "green", size = "sm",
}: { children: ReactNode; tone?: "green" | "orange" | "blue" | "red" | "slate" | "yellow"; size?: "xs" | "sm" | "md" }) {
  const tones = {
    green: "bg-green-100 text-green-800",
    orange: "bg-orange-100 text-orange-700",
    yellow: "bg-amber-100 text-amber-800",
    blue: "bg-blue-100 text-blue-700",
    red: "bg-red-100 text-red-700",
    slate: "bg-slate-100 text-slate-600",
  };
  const sizes = { xs: "text-[10px] px-1.5 py-0.5", sm: "text-xs px-2 py-0.5", md: "text-sm px-2.5 py-1" };
  return <span className={`inline-flex items-center gap-1 rounded-full font-semibold ${tones[tone]} ${sizes[size]}`}>{children}</span>;
}

// --- StatusBadge — DB statusları üçün rəng xəritəsi ---
const STATUS_TONES: Record<string, "green" | "orange" | "yellow" | "red" | "slate" | "blue"> = {
  PENDING: "yellow", APPROVED: "green", ACTIVE: "green", PUBLISHED: "green", CONFIRMED: "green", CHECKED_IN: "green",
  REJECTED: "red", CANCELLED: "red", SUSPENDED: "yellow", EXPIRED: "slate", DRAFT: "slate", PAST_DUE: "orange",
  HOLD: "yellow", BOOKED: "orange", BLOCKED_OFFLINE: "slate", AVAILABLE: "green",
};
export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "slate"}>{label}</Badge>;
}

// --- Modal ---
export function Modal({
  open, onClose, title, children, wide,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${wide ? "max-w-3xl" : "max-w-md"} max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-fade-up`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-lg font-bold leading-tight text-slate-900">{title}</h3>
          <button onClick={onClose} aria-label="Bağla" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={16} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// --- Tabs ---
export function Tabs({
  tabs, active, onChange,
}: { tabs: { id: string; label: string; icon?: ReactNode }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            active === t.id ? "bg-white text-green-700 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          {t.icon && <span aria-hidden className="inline-flex">{t.icon}</span>}
          {t.label}
        </button>
      ))}
    </div>
  );
}

// --- Alert ---
export function Alert({ tone = "info", children }: { tone?: "info" | "warning" | "success" | "error"; children: ReactNode }) {
  const tones = {
    info: "bg-blue-50 text-blue-800 border-blue-200",
    warning: "bg-orange-50 text-orange-800 border-orange-200",
    success: "bg-green-50 text-green-800 border-green-200",
    error: "bg-red-50 text-red-700 border-red-200",
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}
