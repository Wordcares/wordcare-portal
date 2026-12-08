import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { canEditCases, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listApplications, signedUrl, staffNames } from "@/lib/queries";
import { maskPassport } from "@/lib/passport";
import { APP_STATUS, CATEGORY } from "@/lib/labels";
import type { Client } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Avatar, DetailList, EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ActionForm } from "@/components/action-form";
import { ClientFields } from "../client-fields";
import { createOrResetLoginAction, setClientActiveAction, updateClientAction, updatePassportAction, uploadAvatarAction } from "../actions";

export const metadata: Metadata = { title: "Client" };

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const client = data as Client;
  const editable = canEditCases(staff);

  const [apps, photo, { data: staffList }, identity] = await Promise.all([
    listApplications({ clientId: id }),
    signedUrl("avatars", client.profile_photo_path, 600),
    supabase.from("staff").select("id, full_name").eq("is_active", true).order("full_name"),
    editable ? supabase.from("client_identity").select("cnic").eq("client_id", id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const names = await staffNames([client.counsellor_id, ...apps.map((a) => a.manager_id)]);

  return (
    <div className="space-y-6">
      <Link href="/admin/clients" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy"><ArrowLeft className="size-4" /> Clients</Link>

      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar name={client.full_name} src={photo} size={80} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{client.full_name}</h1>
            {!client.is_active ? <Badge tone="danger">Inactive</Badge> : client.auth_user_id ? <Badge tone="success">Portal enabled</Badge> : <Badge tone="pending">No portal login</Badge>}
          </div>
          <div className="mt-3">
            <DetailList items={[
              { label: "Client ID", value: client.client_code },
              { label: "Passport", value: <span className="font-mono">{maskPassport(client.passport_last4)}</span> },
              { label: "Registered", value: formatDate(client.created_at) },
              { label: "Counsellor", value: names.get(client.counsellor_id ?? "") ?? "Not assigned" },
            ]} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Applications ({apps.length})</CardTitle>
          {editable ? <Button asChild size="sm" variant="brand"><Link href={`/admin/applications/new?client=${id}`}><Plus /> New application</Link></Button> : null}
        </CardHeader>
        {apps.length === 0 ? <EmptyState title="No applications yet" /> : (
          <Table>
            <THead><tr><TH>Application</TH><TH>Category</TH><TH>Country</TH><TH>Institution / Program</TH><TH>Manager</TH><TH>Progress</TH><TH>Status</TH></tr></THead>
            <TBody>
              {apps.map((a) => (
                <TR key={a.id}>
                  <TD><Link href={`/admin/applications/${a.id}`} className="font-semibold text-navy hover:underline">{a.application_ref}</Link></TD>
                  <TD>{CATEGORY[a.category].short}<span className="block text-xs text-slate-500">{a.subcategory_name}</span></TD>
                  <TD>{a.country_name ?? "—"}</TD>
                  <TD className="text-xs">{a.institution ?? "—"}<span className="block text-slate-500">{a.program}</span></TD>
                  <TD className="text-xs">{names.get(a.manager_id ?? "") ?? "—"}</TD>
                  <TD className="font-semibold tabular-nums">{a.percent}%</TD>
                  <TD><StatusBadge value={a.status} map={APP_STATUS} /></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      {editable ? (
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Card>
            <CardHeader><CardTitle>Edit client information</CardTitle></CardHeader>
            <CardContent>
              <ActionForm action={updateClientAction}>
                <input type="hidden" name="id" value={id} />
                <ClientFields client={client} staff={staffList ?? []} cnic={identity.data?.cnic} />
                <Button type="submit" className="mt-4">Save changes</Button>
              </ActionForm>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>Portal login</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-slate-600">
                  The client logs in with their <strong>passport number</strong> and password.
                  {client.auth_user_id ? " Resetting creates a new password and the old one stops working." : " No login has been created yet."}
                </p>
                <ActionForm action={createOrResetLoginAction}>
                  <input type="hidden" name="id" value={id} />
                  <Field label="New password (optional)" htmlFor="pw" hint="Leave empty to generate one.">
                    <Input id="pw" name="password" autoComplete="off" />
                  </Field>
                  <Button type="submit" variant="brand" className="mt-3 w-full">{client.auth_user_id ? "Reset password" : "Create portal login"}</Button>
                </ActionForm>
                <ActionForm action={setClientActiveAction} confirm={client.is_active ? "Deactivate this account? The client will no longer be able to log in." : undefined}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="active" value={client.is_active ? "false" : "true"} />
                  <Button type="submit" variant={client.is_active ? "danger" : "default"} className="w-full">
                    {client.is_active ? "Deactivate account" : "Activate account"}
                  </Button>
                </ActionForm>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Passport</CardTitle></CardHeader>
              <CardContent>
                <ActionForm action={updatePassportAction} resetOnSuccess>
                  <input type="hidden" name="id" value={id} />
                  <div className="space-y-3">
                    <Field label="New passport number" htmlFor="pp"><Input id="pp" name="passport_number" required autoCapitalize="characters" /></Field>
                    <Field label="Passport expiry" htmlFor="ppx"><Input id="ppx" name="passport_expiry" type="date" defaultValue={client.passport_expiry ?? ""} /></Field>
                    <Button type="submit" variant="outline" className="w-full">Update passport</Button>
                  </div>
                </ActionForm>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Profile picture</CardTitle></CardHeader>
              <CardContent>
                <ActionForm action={uploadAvatarAction}>
                  <input type="hidden" name="id" value={id} />
                  <Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="py-1.5" />
                  <Button type="submit" variant="outline" className="mt-3 w-full">Upload photo</Button>
                </ActionForm>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
