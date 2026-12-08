import { notFound } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Appointment } from "@/lib/types";
import { AppointmentList } from "@/components/appointment-list";

export default async function AppAppointmentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await requireClient();
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("id, client_id").eq("id", id).maybeSingle();
  if (!app || app.client_id !== client.id) notFound();
  const [{ data }, { data: countries }] = await Promise.all([
    supabase.from("appointments").select("*").eq("application_id", id).order("appt_date", { ascending: false }),
    supabase.from("countries").select("code, name"),
  ]);
  return (
    <AppointmentList
      appointments={(data ?? []) as Appointment[]}
      countries={new Map((countries ?? []).map((c) => [c.code as string, c.name as string]))}
    />
  );
}
