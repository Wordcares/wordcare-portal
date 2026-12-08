"use client";

import { useState } from "react";
import type { AppCategory, Country, Subcategory } from "@/lib/types";
import { CATEGORY } from "@/lib/labels";
import { Field, Input, Select } from "@/components/ui/form";

type StaffOpt = { id: string; full_name: string };
type TemplateOpt = { id: string; name: string; category: AppCategory };

/** Category-aware fields shared by "new application" and "edit application". */
export function ApplicationFields({
  countries, subcategories, staff, templates, initial, categoryLocked = false,
}: {
  countries: Country[];
  subcategories: Subcategory[];
  staff: StaffOpt[];
  templates?: TemplateOpt[];
  initial?: Partial<{ category: AppCategory; subcategory_id: string | null; country_code: string | null; institution: string | null; program: string | null; intake_date: string | null; manager_id: string | null; counsellor_id: string | null }>;
  categoryLocked?: boolean;
}) {
  const [category, setCategory] = useState<AppCategory>(initial?.category ?? "study");
  const labels = {
    study: { inst: "University / Institution", prog: "Program", date: "Intake date" },
    immigration: { inst: "Employer / Sponsor / Institution", prog: "Job position / Route", date: "Expected start date" },
    visit: { inst: "Host / Inviting organisation", prog: "Purpose of visit", date: "Travel date" },
  }[category];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Category *" htmlFor="category">
        {categoryLocked ? (
          <Input value={CATEGORY[category].label} disabled />
        ) : (
          <Select id="category" name="category" value={category} onChange={(e) => setCategory(e.target.value as AppCategory)} required>
            {(Object.keys(CATEGORY) as AppCategory[]).map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Subcategory" htmlFor="subcategory_id">
        <Select id="subcategory_id" name="subcategory_id" defaultValue={initial?.subcategory_id ?? ""} key={category}>
          <option value="">Select…</option>
          {subcategories.filter((s) => s.category === category && s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </Field>
      <Field label="Destination country" htmlFor="country_code">
        <Select id="country_code" name="country_code" defaultValue={initial?.country_code ?? ""}>
          <option value="">Select…</option>
          {countries.filter((c) => c.is_active || c.code === initial?.country_code).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label={labels.date} htmlFor="intake_date"><Input id="intake_date" name="intake_date" type="date" defaultValue={initial?.intake_date ?? ""} /></Field>
      <Field label={labels.inst} htmlFor="institution"><Input id="institution" name="institution" defaultValue={initial?.institution ?? ""} /></Field>
      <Field label={labels.prog} htmlFor="program"><Input id="program" name="program" defaultValue={initial?.program ?? ""} /></Field>
      <Field label="Application manager" htmlFor="manager_id">
        <Select id="manager_id" name="manager_id" defaultValue={initial?.manager_id ?? ""}>
          <option value="">Not assigned</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </Select>
      </Field>
      <Field label="Counsellor" htmlFor="counsellor_id">
        <Select id="counsellor_id" name="counsellor_id" defaultValue={initial?.counsellor_id ?? ""}>
          <option value="">Not assigned</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </Select>
      </Field>
      {templates ? (
        <Field label="Workflow" htmlFor="template_id" hint="Leave on automatic to use the best match for this category, subcategory and country." className="sm:col-span-2">
          <Select id="template_id" name="template_id" defaultValue="" key={`t-${category}`}>
            <option value="">Automatic</option>
            {templates.filter((t) => t.category === category).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
      ) : null}
    </div>
  );
}
