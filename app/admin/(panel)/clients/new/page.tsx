import type { Metadata } from "next";
import { CASE_EDITORS, requireStaff } from "@/lib/auth";
import { isUuid } from "@/lib/staff-guard";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Alert, PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { ClientFields } from "../client-fields";
import { createClientAction } from "../actions";

export const metadata: Metadata = { title: "Register client" };

export default async function NewClientPage({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
  await requireStaff(CASE_EDITORS);
  const supabase = await createClient();
  const { data: staff } = await supabase.from("staff").select("id, full_name").eq("is_active", true).order("full_name");
  // Opened from "Applications Received": start with the applicant's own answers
  const { request } = await searchParams;
  const { data: applicant } = isUuid(request)
    ? await supabase.from("application_requests").select("reference, full_name, email, phone, city, nationality").eq("id", request).maybeSingle()
    : { data: null };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Register new client" description="A client ID is generated automatically. The passport number is the client's login ID." />
      {applicant ? <Alert className="mb-6">Filled in from application {applicant.reference}. After registering, set that application to Registered.</Alert> : null}
      <ActionForm action={createClientAction} resetOnSuccess>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Personal details</CardTitle></CardHeader>
            <CardContent><ClientFields client={applicant ?? undefined} staff={staff ?? []} /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Passport &amp; portal login</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Passport number *" htmlFor="passport_number" hint="Stored securely; only the last 4 characters are shown on screen.">
                <Input id="passport_number" name="passport_number" required autoCapitalize="characters" />
              </Field>
              <div className="flex flex-col justify-end gap-3">
                <Checkbox name="create_login" label="Create portal login now" defaultChecked />
              </div>
              <Field label="Password (optional)" htmlFor="password" hint="Leave empty to generate a secure temporary password." className="sm:col-span-2">
                <Input id="password" name="password" type="text" autoComplete="off" />
              </Field>
            </CardContent>
          </Card>
          <Button type="submit" variant="brand" size="lg">Register client</Button>
        </div>
      </ActionForm>
    </div>
  );
}
