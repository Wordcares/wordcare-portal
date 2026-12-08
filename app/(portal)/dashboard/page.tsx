import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CalendarDays, CheckCircle2, FolderOpen, Hourglass, TriangleAlert } from "lucide-react";
import { requireClient } from "@/lib/auth";
import { listApplications, signedUrl, staffNames } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { maskPassport } from "@/lib/passport";
import { APPT_TYPE, CATEGORY } from "@/lib/labels";
import type { Appointment, NotificationRow } from "@/lib/types";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { Avatar, DetailList, EmptyState, StatCard } from "@/components/ui/misc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationCard } from "@/components/application-card";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const client = await requireClient();
  const supabase = await createClient();
  const apps = await listApplications({ clientId: client.id });
  const appIds = apps.map((a) => a.id);
  const today = new Date().toISOString().slice(0, 10);

  const [photo, names, docsRes, apptRes, notifRes] = await Promise.all([
    signedUrl("avatars", client.profile_photo_path, 3600),
    staffNames([client.counsellor_id, ...apps.map((a) => a.manager_id), ...apps.map((a) => a.counsellor_id)]),
    appIds.length
      ? supabase.from("documents").select("id", { count: "exact", head: true }).in("application_id", appIds)
          .or("status.eq.resubmission_required,client_upload_enabled.eq.true")
      : Promise.resolve({ count: 0 }),
    appIds.length
      ? supabase.from("appointments").select("*").in("application_id", appIds).gte("appt_date", today)
          .in("status", ["scheduled", "confirmed", "rescheduled"]).order("appt_date").limit(3)
      : Promise.resolve({ data: [] }),
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(5),
  ]);

  const active = apps.filter((a) => ["active", "on_hold"].includes(a.status)).length;
  const completed = apps.filter((a) => ["completed", "approved"].includes(a.status)).length;
  const pendingActions = apps.reduce((n, a) => n + a.action_required, 0) + (("count" in docsRes ? docsRes.count : 0) ?? 0);
  const latest = apps[0];
  const counsellor = names.get(client.counsellor_id ?? "") ?? names.get(latest?.counsellor_id ?? "");
  const appointments = (("data" in apptRes ? apptRes.data : []) ?? []) as Appointment[];
  const notifications = (notifRes.data ?? []) as NotificationRow[];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-navy p-6 text-white sm:p-8">
        <div className="absolute -right-16 -top-16 size-64 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
          <Avatar name={client.full_name} src={photo} size={84} />
          <div className="flex-1">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand">Welcome to Wordcare Client Portal</p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{client.full_name}</h1>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
              <Info label="Client ID" value={client.client_code} />
              <Info label="Application ID" value={latest?.application_ref ?? "—"} />
              <Info label="Passport Number" value={maskPassport(client.passport_last4)} />
              <Info label="Registration Date" value={formatDate(client.created_at)} />
              <Info label="Assigned Counsellor" value={counsellor ?? "To be assigned"} />
              <Info label="Application Category" value={latest ? CATEGORY[latest.category].short : "—"} />
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Applications" value={apps.length} icon={FolderOpen} />
        <StatCard label="Active Applications" value={active} icon={Hourglass} tone="brand" />
        <StatCard label="Completed Applications" value={completed} icon={CheckCircle2} tone="success" />
        <StatCard label="Pending Actions" value={pendingActions} icon={TriangleAlert} tone={pendingActions ? "danger" : "slate"} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">Your applications</h2>
        {apps.length === 0 ? (
          <Card><EmptyState icon={FolderOpen} title="No applications yet">Your counsellor will open your application here soon.</EmptyState></Card>
        ) : (
          apps.map((a) => (
            <ApplicationCard key={a.id} app={a} manager={names.get(a.manager_id ?? "")} href={`/applications/${a.id}`} />
          ))
        )}
        {latest ? (
          <p className="text-sm text-slate-500">Your application is progressing. Please check your timeline for the latest updates.</p>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Upcoming appointments</CardTitle>
            <Link href="/appointments" className="text-sm font-semibold text-brand-600">View all</Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointments.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No upcoming appointments" />
            ) : (
              appointments.map((ap) => (
                <div key={ap.id} className="flex items-center gap-3 rounded-xl bg-surface p-3">
                  <div className="flex w-14 flex-col items-center rounded-lg bg-white py-1 text-navy shadow-sm">
                    <span className="text-lg font-bold">{ap.appt_date.slice(8, 10)}</span>
                    <span className="text-[10px] font-semibold uppercase">{formatDate(ap.appt_date).slice(3, 6)}</span>
                  </div>
                  <div className="text-sm">
                    <p className="font-semibold text-navy">{APPT_TYPE[ap.appt_type]}</p>
                    <p className="text-slate-500">{[ap.institution, ap.centre, formatTime(ap.appt_time)].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Latest updates</CardTitle>
            <Link href="/notifications" className="text-sm font-semibold text-brand-600">View all</Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.length === 0 ? (
              <EmptyState icon={Bell} title="No updates yet" />
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="flex gap-3 text-sm">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.is_read ? "bg-slate-300" : "bg-brand"}`} />
                  <div>
                    <p className="font-semibold text-navy">{n.title}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(n.created_at)}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Your details</CardTitle></CardHeader>
        <CardContent>
          <DetailList
            items={[
              { label: "Email", value: client.email },
              { label: "Phone", value: client.phone },
              { label: "City", value: client.city },
              { label: "Nationality", value: client.nationality },
            ]}
          />
          <p className="mt-4 text-xs text-slate-500">To correct any details, please <Link href="/support" className="font-semibold text-brand-600">contact Wordcare</Link>.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">{label}</p>
      <p className="font-semibold text-white">{value}</p>
    </div>
  );
}
