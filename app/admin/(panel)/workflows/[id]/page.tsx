import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp } from "lucide-react";
import { ADMINS, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { referenceData } from "@/lib/queries";
import { CATEGORY } from "@/lib/labels";
import type { AppCategory } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { deleteTemplateStageAction, moveTemplateStageAction, saveTemplateStageAction, updateTemplateAction } from "../actions";

export const metadata: Metadata = { title: "Edit workflow" };

export default async function WorkflowEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff(ADMINS);
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: t }, { data: stages }, ref] = await Promise.all([
    supabase.from("workflow_templates").select("*").eq("id", id).maybeSingle(),
    supabase.from("workflow_template_stages").select("*").eq("template_id", id).order("position"),
    referenceData(),
  ]);
  if (!t) notFound();
  const total = (stages ?? []).reduce((s, x) => s + Number(x.weight), 0);

  return (
    <div className="space-y-6">
      <Link href="/admin/workflows" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy"><ArrowLeft className="size-4" /> Workflows</Link>
      <PageHeader title={t.name} description={`${CATEGORY[t.category as AppCategory].label} · ${(stages ?? []).length} stages · total weight ${total}`} />
      <Card>
        <CardHeader><CardTitle>Settings</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={updateTemplateAction}>
            <input type="hidden" name="id" value={id} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
              <Field label="Name" htmlFor="tn"><Input id="tn" name="name" defaultValue={t.name} /></Field>
              <Field label="Subcategory" htmlFor="ts">
                <Select id="ts" name="subcategory_id" defaultValue={t.subcategory_id ?? ""}><option value="">Any</option>{ref.subcategories.filter((s) => s.category === t.category).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
              </Field>
              <Field label="Country" htmlFor="tc">
                <Select id="tc" name="country_code" defaultValue={t.country_code ?? ""}><option value="">Any</option>{ref.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select>
              </Field>
              <div className="flex items-center gap-4"><Checkbox name="is_active" label="Active" defaultChecked={t.is_active} /><Button type="submit">Save</Button></div>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Stages</CardTitle><p className="text-sm text-slate-500">Weight = how much a stage counts towards progress. Changes apply to new applications only.</p></CardHeader>
        <div className="divide-y divide-slate-100">
          {(stages ?? []).map((s, i) => (
            <div key={s.id} className="flex flex-wrap items-center gap-2 px-5 py-2">
              <span className="w-6 text-xs text-slate-400">{s.position}</span>
              <ActionForm action={saveTemplateStageAction} compact className="flex-1">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="template_id" value={id} />
                <div className="flex flex-wrap items-center gap-2">
                  <Input name="title" defaultValue={s.title} className="h-8 min-w-56 flex-1" />
                  <Input name="weight" type="number" step="0.5" min="0.5" defaultValue={Number(s.weight)} className="h-8 w-20" title="Weight" />
                  <Checkbox name="is_optional" label="Optional" defaultChecked={s.is_optional} />
                  <Button size="sm" variant="outline">Save</Button>
                </div>
              </ActionForm>
              <ActionForm action={moveTemplateStageAction} compact>
                <input type="hidden" name="id" value={s.id} /><input type="hidden" name="template_id" value={id} /><input type="hidden" name="dir" value="up" />
                <button disabled={i === 0} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-4" /></button>
              </ActionForm>
              <ActionForm action={moveTemplateStageAction} compact>
                <input type="hidden" name="id" value={s.id} /><input type="hidden" name="template_id" value={id} /><input type="hidden" name="dir" value="down" />
                <button disabled={i === (stages ?? []).length - 1} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-4" /></button>
              </ActionForm>
              <ActionForm action={deleteTemplateStageAction} compact confirm="Delete this stage from the workflow?">
                <input type="hidden" name="id" value={s.id} /><input type="hidden" name="template_id" value={id} />
                <button className="text-xs font-semibold text-danger hover:underline">Delete</button>
              </ActionForm>
            </div>
          ))}
        </div>
        <CardContent className="border-t border-slate-100">
          <ActionForm action={saveTemplateStageAction} resetOnSuccess>
            <input type="hidden" name="template_id" value={id} />
            <div className="flex flex-wrap items-end gap-2">
              <Field label="New stage" htmlFor="ns" className="min-w-64 flex-1"><Input id="ns" name="title" required /></Field>
              <Field label="Weight" htmlFor="nw"><Input id="nw" name="weight" type="number" step="0.5" min="0.5" defaultValue={1} className="w-24" /></Field>
              <Checkbox name="is_optional" label="Optional" className="h-10" />
              <Button type="submit" variant="brand">Add stage</Button>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
    </div>
  );
}
