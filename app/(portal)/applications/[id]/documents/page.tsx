import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ATTEST_STATUS, ATTEST_TYPE, DOC_STATUS } from "@/lib/labels";
import type { Attestation, DocumentRow } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ClientUpload } from "@/components/client-upload";

export default async function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await requireClient();
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("id, client_id").eq("id", id).maybeSingle();
  if (!app || app.client_id !== client.id) notFound();

  const [{ data: docs }, { data: atts }] = await Promise.all([
    supabase.from("documents").select("*").eq("application_id", id).order("position"),
    supabase.from("document_attestations").select("*").eq("application_id", id).order("created_at"),
  ]);
  const documents = (docs ?? []) as DocumentRow[];
  const attestations = (atts ?? []) as Attestation[];
  const attByDoc = new Map<string, Attestation[]>();
  attestations.forEach((a) => a.document_id && attByDoc.set(a.document_id, [...(attByDoc.get(a.document_id) ?? []), a]));

  const applicable = documents.filter((d) => d.status !== "not_applicable");
  const verified = applicable.filter((d) => d.status === "verified").length;
  const needed = documents.filter((d) => d.client_upload_enabled || d.status === "resubmission_required");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Summary label="Documents verified" value={`${verified} / ${applicable.length}`} />
        <Summary label="Received / in review" value={String(applicable.filter((d) => ["received", "under_review"].includes(d.status)).length)} />
        <Summary label="Waiting for you" value={String(needed.length)} highlight={needed.length > 0} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document checklist</CardTitle>
          <p className="text-sm text-slate-500">When Wordcare requests a document from you, an Upload button appears next to it. Files are stored privately.</p>
        </CardHeader>
        {documents.length === 0 ? (
          <EmptyState title="No documents listed yet" />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Document</TH><TH>Required</TH><TH>Date received</TH><TH>Status</TH><TH>Attestation</TH><TH>Remarks</TH><TH></TH>
              </tr>
            </THead>
            <TBody>
              {documents.map((d) => (
                <TR key={d.id} className={d.status === "not_applicable" ? "opacity-50" : ""}>
                  <TD className="font-medium text-navy">{d.name}</TD>
                  <TD>{d.is_required ? <Badge tone="info">Required</Badge> : <Badge tone="pending">Optional</Badge>}</TD>
                  <TD className="whitespace-nowrap">{formatDate(d.received_at)}</TD>
                  <TD><StatusBadge value={d.status} map={DOC_STATUS} /></TD>
                  <TD>
                    {(attByDoc.get(d.id) ?? []).length === 0 ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {attByDoc.get(d.id)!.map((a) => (
                          <span key={a.id} className="text-xs">
                            <span className="font-semibold">{ATTEST_TYPE[a.attest_type]}:</span> {ATTEST_STATUS[a.status].label}
                          </span>
                        ))}
                      </div>
                    )}
                  </TD>
                  <TD className="max-w-xs text-slate-600">{d.staff_remarks ?? "—"}</TD>
                  <TD className="whitespace-nowrap">
                    {d.client_upload_enabled ? (
                      <ClientUpload documentId={d.id} clientId={client.id} applicationId={id} />
                    ) : d.file_path ? (
                      <a href={`/api/files/document/${d.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
                        <Download className="size-4" /> View
                      </a>
                    ) : null}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader><CardTitle>Document attestation</CardTitle></CardHeader>
        {attestations.length === 0 ? (
          <CardContent><EmptyState title="No attestation in progress">IBCC, HEC, MOFA, embassy and translation steps will appear here.</EmptyState></CardContent>
        ) : (
          <Table>
            <THead><tr><TH>Document</TH><TH>Attestation</TH><TH>Status</TH><TH>Submitted</TH><TH>Completed</TH><TH>Remarks</TH></tr></THead>
            <TBody>
              {attestations.map((a) => (
                <TR key={a.id}>
                  <TD className="font-medium text-navy">{a.document_name}</TD>
                  <TD>{ATTEST_TYPE[a.attest_type]}</TD>
                  <TD><StatusBadge value={a.status} map={ATTEST_STATUS} /></TD>
                  <TD className="whitespace-nowrap">{formatDate(a.submitted_on)}</TD>
                  <TD className="whitespace-nowrap">{formatDate(a.completed_on)}</TD>
                  <TD className="text-slate-600">{a.remarks ?? "—"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

function Summary({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-card border p-4 ${highlight ? "border-brand bg-brand-50" : "border-slate-200 bg-white"}`}>
      <p className="text-2xl font-bold text-navy">{value}</p>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}
