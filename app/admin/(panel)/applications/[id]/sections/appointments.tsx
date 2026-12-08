import { createClient } from "@/lib/supabase/server";
import { APPT_STATUS, APPT_TYPE, enumOptions } from "@/lib/labels";
import type { Appointment, Country } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { deleteAppointmentAction, saveAppointmentAction } from "../../actions";

function ApptFields({ a, countries }: { a?: Appointment; countries: Country[] }) {
  const k = a?.id ?? "new";
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Type" htmlFor={`at-${k}`}>
        <Select id={`at-${k}`} name="appt_type" defaultValue={a?.appt_type ?? "embassy"}>
          {enumOptions(APPT_TYPE).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Status" htmlFor={`as-${k}`}>
        <Select id={`as-${k}`} name="status" defaultValue={a?.status ?? "scheduled"}>
          {enumOptions(APPT_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Date *" htmlFor={`ad-${k}`}><Input id={`ad-${k}`} name="appt_date" type="date" required defaultValue={a?.appt_date ?? ""} /></Field>
      <Field label="Time" htmlFor={`ati-${k}`}><Input id={`ati-${k}`} name="appt_time" type="time" defaultValue={formatTime(a?.appt_time)} /></Field>
      <Field label="Embassy / Institution" htmlFor={`ai-${k}`}><Input id={`ai-${k}`} name="institution" defaultValue={a?.institution ?? ""} /></Field>
      <Field label="Country" htmlFor={`ac-${k}`}>
        <Select id={`ac-${k}`} name="country_code" defaultValue={a?.country_code ?? ""}>
          <option value="">—</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Appointment centre" htmlFor={`ace-${k}`}><Input id={`ace-${k}`} name="centre" defaultValue={a?.centre ?? ""} /></Field>
      <Field label="Reference number" htmlFor={`ar-${k}`}><Input id={`ar-${k}`} name="reference_no" defaultValue={a?.reference_no ?? ""} /></Field>
      <Field label="Address" htmlFor={`aa-${k}`} className="sm:col-span-2"><Input id={`aa-${k}`} name="address" defaultValue={a?.address ?? ""} /></Field>
      <Field label="Instructions for the client" htmlFor={`ain-${k}`} className="sm:col-span-2"><Textarea id={`ain-${k}`} name="instructions" rows={2} defaultValue={a?.instructions ?? ""} /></Field>
    </div>
  );
}

export async function AppointmentsSection({ appId, editable, countries }: { appId: string; editable: boolean; countries: Country[] }) {
  const supabase = await createClient();
  const { data } = await supabase.from("appointments").select("*").eq("application_id", appId).order("appt_date", { ascending: false });
  const items = (data ?? []) as Appointment[];
  return (
    <div className="space-y-6">
      {editable ? (
        <Card>
          <CardHeader><CardTitle>Add appointment</CardTitle><p className="text-sm text-slate-500">The client is notified automatically.</p></CardHeader>
          <CardContent>
            <ActionForm action={saveAppointmentAction} resetOnSuccess>
              <input type="hidden" name="application_id" value={appId} />
              <ApptFields countries={countries} />
              <Button type="submit" variant="brand" className="mt-4">Add appointment</Button>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader><CardTitle>Appointments</CardTitle></CardHeader>
        {items.length === 0 ? <EmptyState title="No appointments" /> : (
          <div className="divide-y divide-slate-100">
            {items.map((a) => (
              <div key={a.id} className="px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy">{APPT_TYPE[a.appt_type]} · {formatDate(a.appt_date)}{a.appt_time ? ` ${formatTime(a.appt_time)}` : ""}</p>
                  <StatusBadge value={a.status} map={APPT_STATUS} />
                </div>
                {editable ? (
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-brand-600">Edit</summary>
                    <ActionForm action={saveAppointmentAction} className="mt-3">
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="application_id" value={appId} />
                      <ApptFields a={a} countries={countries} />
                      <Button size="sm" className="mt-3">Save</Button>
                    </ActionForm>
                    <ActionForm action={deleteAppointmentAction} compact confirm="Delete this appointment?" className="mt-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="application_id" value={appId} />
                      <button className="text-xs font-semibold text-danger hover:underline">Delete</button>
                    </ActionForm>
                  </details>
                ) : <p className="text-sm text-slate-600">{[a.institution, a.centre, a.reference_no].filter(Boolean).join(" · ")}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
