import type { Metadata } from "next";
import Link from "next/link";
import { ADMINS, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { referenceData } from "@/lib/queries";
import { CATEGORY } from "@/lib/labels";
import type { AppCategory } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { createTemplateAction } from "./actions";

export const metadata: Metadata = { title: "Workflows" };

export default async function WorkflowsPage() {
  await requireStaff(ADMINS);
  const supabase = await createClient();
  const [{ data }, ref, { data: counts }] = await Promise.all([
    supabase.from("workflow_templates").select("*, subcategories(name), countries(name)").order("category").order("created_at"),
    referenceData(),
    supabase.from("workflow_template_stages").select("template_id"),
  ]);
  const n = new Map<string, number>();
  (counts ?? []).forEach((c) => n.set(c.template_id as string, (n.get(c.template_id as string) ?? 0) + 1));
  const templates = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Workflows" description="Stage lists used when a new application is created. The most specific match (subcategory + country) wins." />
      {(Object.keys(CATEGORY) as AppCategory[]).map((c) => (
        <Card key={c}>
          <CardHeader><CardTitle>{CATEGORY[c].label}</CardTitle></CardHeader>
          <div className="divide-y divide-slate-100">
            {templates.filter((t) => t.category === c).map((t) => (
              <Link key={t.id} href={`/admin/workflows/${t.id}`} className="flex flex-wrap items-center gap-2 px-5 py-3 hover:bg-slate-50">
                <span className="font-semibold text-navy">{t.name}</span>
                <span className="text-xs text-slate-500">{n.get(t.id) ?? 0} stages · {t.subcategories?.name ?? "any subcategory"} · {t.countries?.name ?? "any country"}</span>
                {!t.is_active ? <Badge tone="pending">Inactive</Badge> : null}
              </Link>
            ))}
          </div>
        </Card>
      ))}
      <Card>
        <CardHeader><CardTitle>New workflow</CardTitle><p className="text-sm text-slate-500">E.g. a special workflow for &ldquo;Work Permit · Serbia&rdquo;. Copy an existing one to start quickly.</p></CardHeader>
        <CardContent>
          <ActionForm action={createTemplateAction}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Name" htmlFor="wf-name"><Input id="wf-name" name="name" required placeholder="Work Permit – Serbia" /></Field>
              <Field label="Category" htmlFor="wf-cat">
                <Select id="wf-cat" name="category">{(Object.keys(CATEGORY) as AppCategory[]).map((c) => <option key={c} value={c}>{CATEGORY[c].short}</option>)}</Select>
              </Field>
              <Field label="Subcategory (optional)" htmlFor="wf-sub">
                <Select id="wf-sub" name="subcategory_id"><option value="">Any</option>{ref.subcategories.map((s) => <option key={s.id} value={s.id}>{CATEGORY[s.category].short} · {s.name}</option>)}</Select>
              </Field>
              <Field label="Country (optional)" htmlFor="wf-country">
                <Select id="wf-country" name="country_code"><option value="">Any</option>{ref.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select>
              </Field>
              <Field label="Copy stages from" htmlFor="wf-copy">
                <Select id="wf-copy" name="copy_from"><option value="">Start empty</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
              </Field>
              <div className="flex items-end"><Button type="submit" variant="brand">Create workflow</Button></div>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
    </div>
  );
}
