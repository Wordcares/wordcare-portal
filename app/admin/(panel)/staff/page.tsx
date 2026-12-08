import type { Metadata } from "next";
import { ADMINS, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STAFF_ROLE, enumOptions } from "@/lib/labels";
import type { Staff } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { createStaffAction, resetStaffPasswordAction, updateStaffAction } from "./actions";

export const metadata: Metadata = { title: "Employees" };

export default async function StaffPage() {
  const me = await requireStaff(ADMINS);
  const supabase = await createClient();
  const { data } = await supabase.from("staff").select("*").order("is_active", { ascending: false }).order("full_name");
  const staff = (data ?? []) as Staff[];
  const roleOptions = enumOptions(Object.fromEntries(Object.entries(STAFF_ROLE).map(([k, v]) => [k, v.label])) as Record<string, string>);

  return (
    <div className="space-y-6">
      <PageHeader title="Employees" description="Wordcare staff accounts and their permissions." />
      <Card>
        <CardHeader><CardTitle>Roles</CardTitle></CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(STAFF_ROLE).map((r) => <p key={r.label}><strong className="text-navy">{r.label}:</strong> <span className="text-slate-600">{r.description}</span></p>)}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Add employee</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={createStaffAction} resetOnSuccess>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
              <Field label="Full name" htmlFor="sf-name"><Input id="sf-name" name="full_name" required /></Field>
              <Field label="Work email" htmlFor="sf-email"><Input id="sf-email" name="email" type="email" required /></Field>
              <Field label="Phone" htmlFor="sf-phone"><Input id="sf-phone" name="phone" /></Field>
              <Field label="Role" htmlFor="sf-role">
                <Select id="sf-role" name="role" defaultValue="counsellor">
                  {roleOptions.filter((o) => me.role === "super_admin" || o.value !== "super_admin").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </Field>
              <Button type="submit" variant="brand">Add</Button>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>All employees ({staff.length})</CardTitle></CardHeader>
        <div className="divide-y divide-slate-100">
          {staff.map((s) => (
            <div key={s.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[1fr_2fr_auto] lg:items-center">
              <div>
                <p className="font-semibold text-navy">{s.full_name} {s.id === me.id ? <span className="text-xs text-slate-400">(you)</span> : null}</p>
                <p className="text-xs text-slate-500">{s.email} · since {formatDate(s.created_at)}</p>
                <div className="mt-1 flex gap-1"><Badge tone="info">{STAFF_ROLE[s.role].label}</Badge>{!s.is_active ? <Badge tone="danger">Inactive</Badge> : null}</div>
              </div>
              <ActionForm action={updateStaffAction} compact>
                <input type="hidden" name="id" value={s.id} />
                <div className="flex flex-wrap items-center gap-2">
                  <Input name="full_name" defaultValue={s.full_name} className="h-9 w-44" />
                  <Input name="phone" defaultValue={s.phone ?? ""} placeholder="Phone" className="h-9 w-36" />
                  <Select name="role" defaultValue={s.role} className="h-9 w-48">
                    {roleOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                  <Checkbox name="is_active" label="Active" defaultChecked={s.is_active} />
                  <Button size="sm">Save</Button>
                </div>
              </ActionForm>
              {s.id !== me.id ? (
                <ActionForm action={resetStaffPasswordAction} compact confirm={`Reset the password for ${s.full_name}?`}>
                  <input type="hidden" name="id" value={s.id} />
                  <Button size="sm" variant="outline">Reset password</Button>
                </ActionForm>
              ) : null}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
