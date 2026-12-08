import Link from "next/link";
import {
  Ban, BadgeCheck, Briefcase, CalendarDays, CheckCircle2, ClipboardList, FileText, GraduationCap, Hourglass, Plane, TriangleAlert, Users,
} from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { APP_STATUS } from "@/lib/labels";
import type { AppStatus } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, PageHeader, StatCard } from "@/components/ui/misc";
import { CategoryChart, HorizontalBars, MonthlyChart } from "./admin-charts";

type Stats = {
  total_clients: number; total_applications: number; study: number; immigration: number; visit: number;
  active: number; completed: number; approved: number; refused: number; pending_documents: number;
  action_required: number; upcoming_appointments: number;
  by_country: { name: string; count: number }[];
  by_status: { name: AppStatus; count: number }[];
  monthly: { month: string; clients: number; applications: number }[];
};

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  const { denied } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_stats");
  const s = (data ?? {}) as Stats;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome, ${staff.full_name.split(" ")[0]}`} description="Overview of all Wordcare clients and applications." />
      {denied ? <Alert tone="error">You do not have permission to open that page.</Alert> : null}

      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Total Clients" value={s.total_clients ?? 0} icon={Users} href="/admin/clients" />
        <StatCard label="Total Applications" value={s.total_applications ?? 0} icon={ClipboardList} href="/admin/applications" />
        <StatCard label="Study Applications" value={s.study ?? 0} icon={GraduationCap} href="/admin/applications?category=study" />
        <StatCard label="Immigration Applications" value={s.immigration ?? 0} icon={Briefcase} href="/admin/applications?category=immigration" />
        <StatCard label="Visit Applications" value={s.visit ?? 0} icon={Plane} href="/admin/applications?category=visit" />
        <StatCard label="Active Applications" value={s.active ?? 0} icon={Hourglass} tone="brand" href="/admin/applications?status=active" />
        <StatCard label="Completed Applications" value={s.completed ?? 0} icon={CheckCircle2} tone="success" href="/admin/applications?status=completed" />
        <StatCard label="Pending Documents" value={s.pending_documents ?? 0} icon={FileText} tone="brand" />
        <StatCard label="Action Required" value={s.action_required ?? 0} icon={TriangleAlert} tone="danger" href="/admin/applications?attention=1" />
        <StatCard label="Upcoming Appointments" value={s.upcoming_appointments ?? 0} icon={CalendarDays} href="/admin/appointments" />
        <StatCard label="Approved Visas" value={s.approved ?? 0} icon={BadgeCheck} tone="success" href="/admin/applications?status=approved" />
        <StatCard label="Refused Applications" value={s.refused ?? 0} icon={Ban} tone="danger" href="/admin/applications?status=refused" />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Applications by category</CardTitle></CardHeader>
          <CardContent>
            <CategoryChart data={[
              { name: "Study", key: "study", count: s.study ?? 0 },
              { name: "Immigration", key: "immigration", count: s.immigration ?? 0 },
              { name: "Visit", key: "visit", count: s.visit ?? 0 },
            ]} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Applications by country (top 10)</CardTitle></CardHeader>
          <CardContent>
            {(s.by_country ?? []).length ? <HorizontalBars data={s.by_country} label="Applications" /> : <p className="py-10 text-center text-sm text-slate-500">No applications yet.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Monthly registrations (last 12 months)</CardTitle></CardHeader>
          <CardContent><MonthlyChart data={s.monthly ?? []} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Application outcomes</CardTitle></CardHeader>
          <CardContent>
            {(s.by_status ?? []).length ? (
              <HorizontalBars label="Applications" data={(s.by_status ?? []).map((r) => ({ name: APP_STATUS[r.name]?.label ?? r.name, count: r.count }))} />
            ) : <p className="py-10 text-center text-sm text-slate-500">No applications yet.</p>}
          </CardContent>
        </Card>
      </div>
      <p className="text-xs text-slate-400">
        Need a list instead of a chart? Use the <Link className="underline" href="/admin/applications">Applications</Link> page filters.
      </p>
    </div>
  );
}
