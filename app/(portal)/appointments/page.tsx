import type { Metadata } from "next";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Appointment } from "@/lib/types";
import { PageHeader } from "@/components/ui/misc";
import { AppointmentList } from "@/components/appointment-list";

export const metadata: Metadata = { title: "Appointments" };

export default async function AppointmentsPage() {
  await requireClient();
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const [{ data }, { data: apps }, { data: countries }] = await Promise.all([
    supabase.from("appointments").select("*").order("appt_date"),
    supabase.from("applications").select("id, application_ref"),
    supabase.from("countries").select("code, name"),
  ]);
  const all = (data ?? []) as Appointment[];
  const open = (a: Appointment) => ["scheduled", "confirmed", "rescheduled"].includes(a.status);
  const upcoming = all.filter((a) => a.appt_date >= today && open(a));
  const past = all.filter((a) => !(a.appt_date >= today && open(a))).reverse();
  const refs = new Map((apps ?? []).map((a) => [a.id as string, a.application_ref as string]));
  const cmap = new Map((countries ?? []).map((c) => [c.code as string, c.name as string]));
  return (
    <div className="space-y-8">
      <PageHeader title="Appointments" description="Embassy, biometrics, interview and medical appointments for all your applications." />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Upcoming</h2>
        <AppointmentList appointments={upcoming} refs={refs} countries={cmap} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Completed and past</h2>
        <AppointmentList appointments={past} refs={refs} countries={cmap} />
      </section>
    </div>
  );
}
