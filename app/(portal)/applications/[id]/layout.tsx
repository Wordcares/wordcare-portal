import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireClient } from "@/lib/auth";
import { getApplication } from "@/lib/queries";
import { APP_STATUS, CATEGORY } from "@/lib/labels";
import { StatusBadge } from "@/components/ui/badge";
import { AppTabs } from "@/components/app-tabs";

export default async function ApplicationLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await requireClient();
  const data = await getApplication(id);
  if (!data || data.app.client_id !== client.id) notFound();
  const { app } = data;

  return (
    <div className="space-y-6">
      <Link href="/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy">
        <ArrowLeft className="size-4" /> My Applications
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">{CATEGORY[app.category].label}</p>
          <h1 className="text-2xl font-bold">
            {app.subcategories?.name ?? CATEGORY[app.category].short}
            {app.countries?.name ? ` · ${app.countries.name}` : ""}
          </h1>
          <p className="text-sm text-slate-500">Application ID {app.application_ref}</p>
        </div>
        <StatusBadge value={app.status} map={APP_STATUS} />
      </div>
      <AppTabs
        base={`/applications/${id}`}
        tabs={[
          { href: "", label: "Overview" },
          { href: "/timeline", label: "Timeline" },
          { href: "/documents", label: "Documents" },
          { href: "/appointments", label: "Appointments" },
          { href: "/payments", label: "Payments" },
        ]}
      />
      {children}
    </div>
  );
}
