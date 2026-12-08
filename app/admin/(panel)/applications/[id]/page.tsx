import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { canEditCases, canEditFinance, isAdmin, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getApplication, referenceData } from "@/lib/queries";
import { calculateProgress } from "@/lib/progress";
import { maskPassport } from "@/lib/passport";
import { APP_STATUS, CATEGORY } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/progress-ring";
import { StagesSection } from "./sections/stages";
import { DetailsSection } from "./sections/details";
import { DocumentsSection } from "./sections/documents";
import { AttestationSection } from "./sections/attestation";
import { AppointmentsSection } from "./sections/appointments";
import { PaymentsSection } from "./sections/payments";
import { NotesSection } from "./sections/notes";

export const metadata: Metadata = { title: "Application" };

const TABS = [
  { key: "stages", label: "Workflow & Progress" },
  { key: "details", label: "Details & Status" },
  { key: "documents", label: "Documents" },
  { key: "attestation", label: "Attestation" },
  { key: "appointments", label: "Appointments" },
  { key: "payments", label: "Payments" },
  { key: "notes", label: "Notes & History" },
] as const;

export default async function AdminApplicationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const tab = TABS.find((t) => t.key === rawTab)?.key ?? "stages";
  const data = await getApplication(id);
  if (!data) notFound();
  const { app, stages } = data;
  const progress = calculateProgress(stages);
  const edit = canEditCases(staff);
  const supabase = await createClient();

  return (
    <div className="space-y-6">
      <Link href="/admin/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy"><ArrowLeft className="size-4" /> Applications</Link>
      <div className="flex flex-col gap-5 rounded-card border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center">
        <ProgressRing percent={progress.percent} size={110} stroke={10} label="Complete" />
        <div className="flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">{app.application_ref}</h1>
            <StatusBadge value={app.status} map={APP_STATUS} />
          </div>
          <p className="font-semibold text-navy">
            {CATEGORY[app.category].short}{app.subcategories?.name ? ` · ${app.subcategories.name}` : ""}{app.countries?.name ? ` · ${app.countries.name}` : ""}
          </p>
          <p className="text-sm text-slate-600">
            Client: <Link href={`/admin/clients/${app.clients?.id}`} className="font-semibold text-brand-600 hover:underline">{app.clients?.full_name}</Link>
            {" · "}{app.clients?.client_code}{" · Passport "}{maskPassport(app.clients?.passport_last4)}
          </p>
          <p className="text-xs text-slate-500">{progress.completed} of {progress.applicable} applicable stages completed</p>
        </div>
      </div>

      <div className="-mx-1 flex gap-1 overflow-x-auto border-b border-slate-200 px-1">
        {TABS.map((t) => (
          <Link key={t.key} href={`?tab=${t.key}`} scroll={false}
            className={cn("whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold", tab === t.key ? "border-brand text-navy" : "border-transparent text-slate-500 hover:text-navy")}>
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "stages" ? <StagesSection appId={id} stages={stages} editable={edit} /> : null}
      {tab === "details" ? (
        <DetailsSection app={app} editable={edit} canDelete={isAdmin(staff)} ref_={await referenceData()}
          staff={(await supabase.from("staff").select("id, full_name").eq("is_active", true).order("full_name")).data ?? []} />
      ) : null}
      {tab === "documents" ? <DocumentsSection appId={id} clientId={app.client_id} editable={edit} /> : null}
      {tab === "attestation" ? <AttestationSection appId={id} editable={edit} /> : null}
      {tab === "appointments" ? <AppointmentsSection appId={id} editable={edit} countries={(await referenceData()).countries} /> : null}
      {tab === "payments" ? <PaymentsSection appId={id} clientId={app.client_id} editable={canEditFinance(staff)} canDelete={isAdmin(staff)} /> : null}
      {tab === "notes" ? <NotesSection appId={id} editable={edit} /> : null}
    </div>
  );
}
