import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { APPT_STATUS, APPT_TYPE } from "@/lib/labels";
import type { Appointment } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Appointments" };

type Row = Appointment & { applications: { application_ref: string; clients: { full_name: string; phone: string | null } | null } | null };

export default async function AdminAppointmentsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireStaff();
  const { show } = await searchParams;
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  let q = supabase.from("appointments").select("*, applications(application_ref, clients(full_name, phone))").limit(300);
  q = show === "past" ? q.lt("appt_date", today).order("appt_date", { ascending: false }) : q.gte("appt_date", today).order("appt_date").order("appt_time");
  const { data } = await q;
  const rows = (data ?? []) as Row[];
  return (
    <div>
      <PageHeader title="Appointments" description="Embassy, biometrics and interview appointments across all clients."
        actions={<>
          <Button asChild size="sm" variant={show === "past" ? "outline" : "default"}><Link href="/admin/appointments">Upcoming</Link></Button>
          <Button asChild size="sm" variant={show === "past" ? "default" : "outline"}><Link href="/admin/appointments?show=past">Past</Link></Button>
        </>} />
      <Card>
        {rows.length === 0 ? <EmptyState icon={CalendarDays} title="No appointments" /> : (
          <Table>
            <THead><tr><TH>Date</TH><TH>Type</TH><TH>Client</TH><TH>Embassy / Centre</TH><TH>Reference</TH><TH>Status</TH></tr></THead>
            <TBody>
              {rows.map((a) => (
                <TR key={a.id}>
                  <TD className="whitespace-nowrap font-semibold text-navy">{formatDate(a.appt_date)}<span className="block text-xs font-normal text-slate-500">{formatTime(a.appt_time)}</span></TD>
                  <TD>{APPT_TYPE[a.appt_type]}</TD>
                  <TD className="text-xs">
                    <Link href={`/admin/applications/${a.application_id}?tab=appointments`} className="font-semibold hover:underline">{a.applications?.clients?.full_name}</Link>
                    <span className="block text-slate-500">{a.applications?.application_ref} · {a.applications?.clients?.phone ?? ""}</span>
                  </TD>
                  <TD className="text-xs">{[a.institution, a.centre].filter(Boolean).join(" · ") || "—"}</TD>
                  <TD className="text-xs">{a.reference_no ?? "—"}</TD>
                  <TD><StatusBadge value={a.status} map={APPT_STATUS} /></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
