import { Check, Circle, CircleDashed, Clock, Loader, MinusCircle, PauseCircle, TriangleAlert, X } from "lucide-react";
import { STAGE_STATUS } from "@/lib/labels";
import type { Stage, StageStatus } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";

const icon: Record<StageStatus, { Icon: typeof Check; cls: string }> = {
  completed: { Icon: Check, cls: "bg-success text-white" },
  in_progress: { Icon: Loader, cls: "bg-brand text-white" },
  pending: { Icon: Circle, cls: "bg-slate-200 text-slate-500" },
  action_required: { Icon: TriangleAlert, cls: "bg-brand text-white" },
  on_hold: { Icon: PauseCircle, cls: "bg-amber text-white" },
  not_applicable: { Icon: MinusCircle, cls: "bg-slate-100 text-slate-400" },
  rejected: { Icon: X, cls: "bg-danger text-white" },
};

export function StageTimeline({ stages, showDates = true }: { stages: Stage[]; showDates?: boolean }) {
  return (
    <ol className="relative">
      {stages.map((s, i) => {
        const { Icon, cls } = icon[s.status];
        const last = i === stages.length - 1;
        const muted = s.status === "not_applicable";
        return (
          <li key={s.id} className="relative flex gap-4 pb-6">
            {!last ? (
              <span
                className={cn("absolute left-4 top-9 -ml-px h-[calc(100%-2.25rem)] w-0.5", s.status === "completed" ? "bg-success" : "bg-slate-200")}
                aria-hidden
              />
            ) : null}
            <span className={cn("relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white", cls)}>
              <Icon className="size-4" />
            </span>
            <div className={cn("flex-1 rounded-xl border border-slate-100 bg-white p-3", s.status === "in_progress" && "border-brand/40 bg-brand-50/40", s.status === "action_required" && "border-brand bg-brand-50", muted && "opacity-60")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-navy">
                  <span className="mr-2 text-xs text-slate-400">{String(s.position).padStart(2, "0")}</span>
                  {s.title}
                </p>
                <StatusBadge value={s.status} map={STAGE_STATUS} />
              </div>
              {s.client_remarks ? <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{s.client_remarks}</p> : null}
              {showDates ? (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><CircleDashed className="size-3" /> Created {formatDate(s.created_at)}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="size-3" /> Updated {formatDate(s.updated_at)}</span>
                  {s.completed_at ? (
                    <span className="inline-flex items-center gap-1 text-success"><Check className="size-3" /> Completed {formatDate(s.completed_at)}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
