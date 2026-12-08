import type { Metadata } from "next";
import { ADMINS, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { referenceData } from "@/lib/queries";
import { CATEGORY } from "@/lib/labels";
import type { AppCategory } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import {
  addCountryAction, addDocTemplateAction, addSubcategoryAction, deleteDocTemplateAction, toggleCountryAction, toggleSubcategoryAction,
} from "./actions";

export const metadata: Metadata = { title: "Settings" };

function Toggle({ action, field, value, active }: { action: typeof toggleCountryAction; field: string; value: string; active: boolean }) {
  return (
    <ActionForm action={action} compact>
      <input type="hidden" name={field} value={value} />
      <input type="hidden" name="active" value={active ? "false" : "true"} />
      <button className={`text-xs font-semibold hover:underline ${active ? "text-slate-500" : "text-success"}`}>{active ? "Disable" : "Enable"}</button>
    </ActionForm>
  );
}

export default async function SettingsPage() {
  await requireStaff(ADMINS);
  const supabase = await createClient();
  const [ref, { data: docs }] = await Promise.all([
    referenceData(),
    supabase.from("document_templates").select("*").order("category").order("position"),
  ]);
  const cats = Object.keys(CATEGORY) as AppCategory[];

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Countries, subcategories and default document checklists." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Countries</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <ActionForm action={addCountryAction} resetOnSuccess>
              <div className="flex gap-2"><Input name="code" placeholder="Code e.g. RO" maxLength={2} className="w-28 uppercase" /><Input name="name" placeholder="Country name" /><Button>Add</Button></div>
            </ActionForm>
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto text-sm">
              {ref.countries.map((c) => (
                <li key={c.code} className="flex items-center justify-between py-2">
                  <span className={c.is_active ? "" : "text-slate-400 line-through"}><span className="mr-2 font-mono text-xs text-slate-400">{c.code}</span>{c.name}</span>
                  <Toggle action={toggleCountryAction} field="code" value={c.code} active={c.is_active} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Subcategories</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <ActionForm action={addSubcategoryAction} resetOnSuccess>
              <div className="flex gap-2">
                <Select name="category" className="w-40">{cats.map((c) => <option key={c} value={c}>{CATEGORY[c].short}</option>)}</Select>
                <Input name="name" placeholder="Subcategory name" /><Button>Add</Button>
              </div>
            </ActionForm>
            {cats.map((c) => (
              <div key={c}>
                <p className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-400">{CATEGORY[c].short}</p>
                <ul className="divide-y divide-slate-100 text-sm">
                  {ref.subcategories.filter((s) => s.category === c).map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-1.5">
                      <span className={s.is_active ? "" : "text-slate-400 line-through"}>{s.name}</span>
                      <Toggle action={toggleSubcategoryAction} field="id" value={s.id} active={s.is_active} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Default document checklists</CardTitle><p className="text-sm text-slate-500">Copied into every new application of that category. Staff can still add or remove documents per application.</p></CardHeader>
        <CardContent className="space-y-4">
          <ActionForm action={addDocTemplateAction} resetOnSuccess>
            <div className="flex flex-wrap items-center gap-2">
              <Select name="category" className="w-40">{cats.map((c) => <option key={c} value={c}>{CATEGORY[c].short}</option>)}</Select>
              <Input name="name" placeholder="Document name" className="max-w-sm" />
              <Checkbox name="is_required" label="Required" defaultChecked />
              <Button>Add</Button>
            </div>
          </ActionForm>
          <div className="grid gap-6 md:grid-cols-3">
            {cats.map((c) => (
              <div key={c}>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{CATEGORY[c].short}</p>
                <ul className="mt-1 divide-y divide-slate-100 text-sm">
                  {(docs ?? []).filter((d) => d.category === c).map((d) => (
                    <li key={d.id} className="flex items-center justify-between py-1.5">
                      <span>{d.name}{!d.is_required ? <span className="ml-1 text-xs text-slate-400">(optional)</span> : null}</span>
                      <ActionForm action={deleteDocTemplateAction} compact confirm={`Remove "${d.name}" from the default ${CATEGORY[c].short} checklist?`}>
                        <input type="hidden" name="id" value={d.id} />
                        <button className="text-xs font-semibold text-danger hover:underline">Remove</button>
                      </ActionForm>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
