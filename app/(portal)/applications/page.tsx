import type { Metadata } from "next";
import { FolderOpen } from "lucide-react";
import { requireClient } from "@/lib/auth";
import { listApplications, staffNames } from "@/lib/queries";
import { CATEGORY } from "@/lib/labels";
import type { AppCategory } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { ApplicationCard } from "@/components/application-card";

export const metadata: Metadata = { title: "My Applications" };

export default async function ApplicationsPage() {
  const client = await requireClient();
  const apps = await listApplications({ clientId: client.id });
  const names = await staffNames(apps.map((a) => a.manager_id));
  const groups = (Object.keys(CATEGORY) as AppCategory[]).map((c) => ({ c, items: apps.filter((a) => a.category === c) }));

  return (
    <div>
      <PageHeader title="My Applications" description="All your Wordcare applications, grouped by category." />
      {apps.length === 0 ? (
        <Card><EmptyState icon={FolderOpen} title="No applications yet">Your counsellor will open your application here soon.</EmptyState></Card>
      ) : (
        <div className="space-y-8">
          {groups.filter((g) => g.items.length).map(({ c, items }) => (
            <section key={c} className="space-y-3">
              <h2 className="text-lg font-bold">{CATEGORY[c].label} <span className="text-slate-400">({items.length})</span></h2>
              {items.map((a) => (
                <ApplicationCard key={a.id} app={a} manager={names.get(a.manager_id ?? "")} href={`/applications/${a.id}`} />
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
