import type { Metadata } from "next";
import Link from "next/link";
import { CASE_EDITORS, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { referenceData } from "@/lib/queries";
import { maskPassport } from "@/lib/passport";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { Alert, PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { ApplicationFields } from "../application-fields";
import { createApplicationAction } from "../actions";

export const metadata: Metadata = { title: "New application" };

export default async function NewApplicationPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  await requireStaff(CASE_EDITORS);
  const { client: clientId } = await searchParams;
  const supabase = await createClient();
  const [ref, { data: staff }, { data: templates }, { data: clients }] = await Promise.all([
    referenceData(),
    supabase.from("staff").select("id, full_name").eq("is_active", true).order("full_name"),
    supabase.from("workflow_templates").select("id, name, category").eq("is_active", true).order("name"),
    supabase.from("clients").select("id, full_name, client_code, passport_last4").eq("is_active", true).order("created_at", { ascending: false }).limit(500),
  ]);

  return (
    <div className="max-w-3xl">
      <PageHeader title="New application" description="Workflow stages and the document checklist are created automatically from the chosen category." />
      {(clients ?? []).length === 0 ? (
        <Alert>Register a client first. <Link className="font-semibold underline" href="/admin/clients/new">Register client</Link></Alert>
      ) : (
        <Card>
          <CardContent className="py-6">
            <ActionForm action={createApplicationAction}>
              <div className="space-y-4">
                <Field label="Client *" htmlFor="client_id">
                  <Select id="client_id" name="client_id" defaultValue={clientId ?? ""} required>
                    <option value="">Select client…</option>
                    {(clients ?? []).map((c) => (
                      <option key={c.id} value={c.id}>{c.full_name} · {c.client_code} · {maskPassport(c.passport_last4)}</option>
                    ))}
                  </Select>
                </Field>
                <ApplicationFields countries={ref.countries} subcategories={ref.subcategories} staff={staff ?? []} templates={templates ?? []} />
                <Button type="submit" variant="brand" size="lg">Create application</Button>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
