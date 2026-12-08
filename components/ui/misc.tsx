import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn, initials } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "navy",
  href,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: "navy" | "brand" | "success" | "danger" | "slate";
  href?: string;
}) {
  const tones = {
    navy: "bg-navy-50 text-navy",
    brand: "bg-brand-50 text-brand-600",
    success: "bg-success-50 text-success",
    danger: "bg-danger-50 text-danger",
    slate: "bg-slate-100 text-slate-600",
  };
  const body = (
    <div className="flex items-center gap-4 rounded-card border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md">
      <span className={cn("flex size-11 items-center justify-center rounded-xl", tones[tone])}>
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-2xl font-bold text-navy">{value}</p>
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
    </div>
  );
  return href ? <a href={href}>{body}</a> : body;
}

export function EmptyState({ icon: Icon = Info, title, children }: { icon?: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-navy-50 text-navy">
        <Icon className="size-6" />
      </span>
      <p className="font-semibold text-navy">{title}</p>
      {children ? <div className="max-w-md text-sm text-slate-500">{children}</div> : null}
    </div>
  );
}

export function Alert({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "success" | "error";
  children: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: "bg-navy-50 text-navy border-navy/10",
    success: "bg-success-50 text-success border-success/20",
    error: "bg-danger-50 text-danger border-danger/20",
  };
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : Info;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-xl border px-4 py-3 text-sm", styles[tone], className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Avatar({ name, src, size = 48 }: { name: string; src?: string | null; size?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} width={size} height={size} className="rounded-full object-cover ring-2 ring-white" style={{ width: size, height: size }} />
  ) : (
    <span
      className="flex items-center justify-center rounded-full bg-brand text-white font-bold ring-2 ring-white"
      style={{ width: size, height: size, fontSize: size / 2.6 }}
      aria-label={name}
    >
      {initials(name)}
    </span>
  );
}

export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.label} className="flex flex-col">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{it.label}</dt>
          <dd className="text-sm font-medium text-slate-800">{it.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
