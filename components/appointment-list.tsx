import { CalendarDays, Hash, MapPin } from "lucide-react";
import { APPT_STATUS, APPT_TYPE } from "@/lib/labels";
import type { Appointment } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";

export function AppointmentList({
  appointments,
  refs,
  countries,
}: {
  appointments: Appointment[];
  refs?: Map<string, string>;
  countries?: Map<string, string>;
}) {
  if (appointments.length === 0) return <EmptyState icon={CalendarDays} title="No appointments" />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {appointments.map((a) => (
        <div key={a.id} className="rounded-card border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-navy">{APPT_TYPE[a.appt_type]}</p>
              <p className="text-sm text-slate-500">{[a.institution, countries?.get(a.country_code ?? "")].filter(Boolean).join(" · ")}</p>
            </div>
            <StatusBadge value={a.status} map={APPT_STATUS} />
          </div>
          <div className="mt-4 space-y-1.5 text-sm text-slate-700">
            <p className="flex items-center gap-2"><CalendarDays className="size-4 text-brand-600" /> {formatDate(a.appt_date)}{a.appt_time ? ` at ${formatTime(a.appt_time)}` : ""}</p>
            {a.centre || a.address ? <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" /> {[a.centre, a.address].filter(Boolean).join(", ")}</p> : null}
            {a.reference_no ? <p className="flex items-center gap-2"><Hash className="size-4 text-brand-600" /> Reference {a.reference_no}</p> : null}
          </div>
          {a.instructions ? <p className="mt-3 whitespace-pre-line rounded-xl bg-surface p-3 text-sm text-slate-600">{a.instructions}</p> : null}
          {refs?.get(a.application_id) ? <p className="mt-3 text-xs text-slate-400">Application {refs.get(a.application_id)}</p> : null}
        </div>
      ))}
    </div>
  );
}
