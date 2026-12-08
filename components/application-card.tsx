import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, Globe, UserCog } from "lucide-react";
import { ProgressRing } from "@/components/progress-ring";
import { StatusBadge } from "@/components/ui/badge";
import { APP_STATUS, CATEGORY } from "@/lib/labels";
import type { AppSummary } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

export function ApplicationCard({ app, manager, href }: { app: AppSummary; manager?: string; href: string }) {
  const closedNegative = ["refused", "withdrawn", "cancelled"].includes(app.status);
  return (
    <div className="flex flex-col gap-5 rounded-card border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
      <ProgressRing percent={app.percent} size={120} stroke={11} label="Completed" className="mx-auto shrink-0 sm:mx-0" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-navy px-2 py-0.5 text-xs font-bold text-white">{CATEGORY[app.category].short}</span>
          <StatusBadge value={app.status} map={APP_STATUS} />
          {app.action_required > 0 ? (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{app.action_required} action required</span>
          ) : null}
        </div>
        <p className="text-lg font-semibold text-navy">
          {app.subcategory_name ?? CATEGORY[app.category].short}
          {app.country_name ? ` · ${app.country_name}` : ""}
        </p>
        <p className="text-xs text-slate-500">Application ID: <span className="font-semibold text-slate-700">{app.application_ref}</span></p>
        <div className="grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
          {app.institution ? <span className="flex items-center gap-1.5"><Building2 className="size-4 text-slate-400" /> {app.institution}</span> : null}
          {app.program ? <span className="flex items-center gap-1.5"><Globe className="size-4 text-slate-400" /> {app.program}</span> : null}
          {app.intake_date ? <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-slate-400" /> {formatDate(app.intake_date)}</span> : null}
          {manager ? <span className="flex items-center gap-1.5"><UserCog className="size-4 text-slate-400" /> {manager}</span> : null}
        </div>
        {closedNegative && app.status_note ? <p className="text-sm text-danger">{app.status_note}</p> : null}
      </div>
      <Link href={href} className="inline-flex items-center gap-1 self-end text-sm font-semibold text-brand-600 hover:underline sm:self-center">
        View details <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
