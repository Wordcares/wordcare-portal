import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DOC_STATUS, enumOptions } from "@/lib/labels";
import type { DocumentRow } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { addDocumentAction, deleteDocumentAction, updateDocumentAction, uploadDocumentFileAction } from "../../actions";

export async function DocumentsSection({ appId, clientId, editable }: { appId: string; clientId: string; editable: boolean }) {
  const supabase = await createClient();
  const { data } = await supabase.from("documents").select("*").eq("application_id", appId).order("position").order("created_at");
  const docs = (data ?? []) as DocumentRow[];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Document checklist</CardTitle>
          <p className="text-sm text-slate-500">Tick &ldquo;Client can upload&rdquo; to request a file from the client; the button disappears after they upload.</p>
        </CardHeader>
        {docs.length === 0 ? <EmptyState title="No documents" /> : (
          <div className="divide-y divide-slate-100">
            {docs.map((d) => (
              <div key={d.id} className="grid gap-3 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]">
                <div>
                  <p className="font-semibold text-navy">{d.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge value={d.status} map={DOC_STATUS} />
                    <span className="text-slate-500">{d.is_required ? "Required" : "Optional"}</span>
                    {d.file_path ? (
                      <a href={`/api/files/document/${d.id}`} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
                        <Download className="size-3" /> {d.file_name ?? "File"}{d.uploaded_by_client ? " (client upload)" : ""}
                      </a>
                    ) : null}
                  </div>
                  {editable ? (
                    <div className="mt-2 flex flex-wrap items-start gap-3">
                      <ActionForm action={uploadDocumentFileAction} compact>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="application_id" value={appId} />
                        <input type="hidden" name="client_id" value={clientId} />
                        <div className="flex items-center gap-2">
                          <input type="file" name="file" required className="max-w-44 text-xs" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" />
                          <Button size="sm" variant="outline">Upload</Button>
                        </div>
                      </ActionForm>
                      <ActionForm action={deleteDocumentAction} compact confirm="Remove this document (and its file) from the checklist?">
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="application_id" value={appId} />
                        <button className="text-xs font-semibold text-danger hover:underline">Remove</button>
                      </ActionForm>
                    </div>
                  ) : null}
                </div>
                {editable ? (
                  <ActionForm action={updateDocumentAction} compact>
                    <input type="hidden" name="id" value={d.id} />
                    <input type="hidden" name="application_id" value={appId} />
                    <div className="grid gap-2 md:grid-cols-[170px_140px_1fr_auto]">
                      <Select name="status" defaultValue={d.status} className="h-9">
                        {enumOptions(DOC_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </Select>
                      <Input name="received_at" type="date" defaultValue={d.received_at ?? ""} className="h-9" title="Date received" />
                      <Textarea name="staff_remarks" rows={1} defaultValue={d.staff_remarks ?? ""} placeholder="Remarks for the client" className="min-h-9" />
                      <Button size="sm" className="h-9">Save</Button>
                    </div>
                    <div className="mt-2 flex gap-4">
                      <Checkbox name="is_required" label="Required" defaultChecked={d.is_required} />
                      <Checkbox name="client_upload_enabled" label="Client can upload" defaultChecked={d.client_upload_enabled} />
                    </div>
                  </ActionForm>
                ) : <p className="text-sm text-slate-600">{d.staff_remarks ?? "—"}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
      {editable ? (
        <Card>
          <CardHeader><CardTitle>Add document to checklist</CardTitle></CardHeader>
          <CardContent>
            <ActionForm action={addDocumentAction} resetOnSuccess>
              <input type="hidden" name="application_id" value={appId} />
              <div className="flex flex-wrap items-end gap-3">
                <Field label="Document name" htmlFor="doc-name" className="min-w-64 flex-1"><Input id="doc-name" name="name" required /></Field>
                <Checkbox name="is_required" label="Required" defaultChecked className="h-10" />
                <Checkbox name="client_upload_enabled" label="Client can upload" className="h-10" />
                <Button type="submit" variant="brand">Add</Button>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
