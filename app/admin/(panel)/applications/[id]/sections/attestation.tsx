import { createClient } from "@/lib/supabase/server";
import { ATTEST_STATUS, ATTEST_TYPE, enumOptions } from "@/lib/labels";
import type { Attestation } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { deleteAttestationAction, saveAttestationAction } from "../../actions";

function AttestationFields({ a, docs }: { a?: Attestation; docs: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Document" htmlFor={`doc-${a?.id ?? "new"}`}>
        <Select id={`doc-${a?.id ?? "new"}`} name="document_id" defaultValue={a?.document_id ?? ""}>
          <option value="">Other (type name)</option>
          {docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
      </Field>
      <Field label="Or document name" htmlFor={`dn-${a?.id ?? "new"}`}><Input id={`dn-${a?.id ?? "new"}`} name="document_name" defaultValue={a?.document_id ? "" : a?.document_name ?? ""} /></Field>
      <Field label="Attestation" htmlFor={`t-${a?.id ?? "new"}`}>
        <Select id={`t-${a?.id ?? "new"}`} name="attest_type" defaultValue={a?.attest_type ?? "ibcc"}>
          {enumOptions(ATTEST_TYPE).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Status" htmlFor={`s-${a?.id ?? "new"}`}>
        <Select id={`s-${a?.id ?? "new"}`} name="status" defaultValue={a?.status ?? "pending"}>
          {enumOptions(ATTEST_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Submitted on" htmlFor={`so-${a?.id ?? "new"}`}><Input id={`so-${a?.id ?? "new"}`} name="submitted_on" type="date" defaultValue={a?.submitted_on ?? ""} /></Field>
      <Field label="Completed on" htmlFor={`co-${a?.id ?? "new"}`}><Input id={`co-${a?.id ?? "new"}`} name="completed_on" type="date" defaultValue={a?.completed_on ?? ""} /></Field>
      <Field label="Remarks (visible to client)" htmlFor={`r-${a?.id ?? "new"}`} className="sm:col-span-2"><Textarea id={`r-${a?.id ?? "new"}`} name="remarks" rows={1} defaultValue={a?.remarks ?? ""} /></Field>
    </div>
  );
}

export async function AttestationSection({ appId, editable }: { appId: string; editable: boolean }) {
  const supabase = await createClient();
  const [{ data }, { data: docs }] = await Promise.all([
    supabase.from("document_attestations").select("*").eq("application_id", appId).order("created_at"),
    supabase.from("documents").select("id, name").eq("application_id", appId).order("position"),
  ]);
  const items = (data ?? []) as Attestation[];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Attestation tracking</CardTitle><p className="text-sm text-slate-500">IBCC, HEC, MOFA, embassy legalization, notary and certified translation.</p></CardHeader>
        {items.length === 0 ? <EmptyState title="No attestation records" /> : (
          <div className="divide-y divide-slate-100">
            {items.map((a) => (
              <div key={a.id} className="px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy">{a.document_name} · {ATTEST_TYPE[a.attest_type]}</p>
                  <StatusBadge value={a.status} map={ATTEST_STATUS} />
                  <span className="text-xs text-slate-500">Submitted {formatDate(a.submitted_on)} · Completed {formatDate(a.completed_on)}</span>
                </div>
                {editable ? (
                  <>
                    <ActionForm action={saveAttestationAction} compact>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="application_id" value={appId} />
                      <AttestationFields a={a} docs={docs ?? []} />
                      <Button size="sm" className="mt-3">Save</Button>
                    </ActionForm>
                    <ActionForm action={deleteAttestationAction} compact confirm="Delete this attestation record?" className="mt-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="application_id" value={appId} />
                      <button className="text-xs font-semibold text-danger hover:underline">Delete</button>
                    </ActionForm>
                  </>
                ) : a.remarks ? <p className="text-sm text-slate-600">{a.remarks}</p> : null}
              </div>
            ))}
          </div>
        )}
      </Card>
      {editable ? (
        <Card>
          <CardHeader><CardTitle>Add attestation</CardTitle></CardHeader>
          <CardContent>
            <ActionForm action={saveAttestationAction} resetOnSuccess>
              <input type="hidden" name="application_id" value={appId} />
              <AttestationFields docs={docs ?? []} />
              <Button type="submit" variant="brand" className="mt-4">Add attestation</Button>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
