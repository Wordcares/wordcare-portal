import { STAGE_STATUS, enumOptions } from "@/lib/labels";
import { stageShare } from "@/lib/progress";
import type { Stage } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/action-form";
import { addStageAction, configureStageAction, deleteStageAction, updateStageAction } from "../../actions";

export function StagesSection({ appId, stages, editable }: { appId: string; stages: Stage[]; editable: boolean }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Workflow stages</CardTitle>
          <p className="text-sm text-slate-500">
            Change a stage&apos;s status and remarks, then press Save. Remarks are visible to the client and trigger a notification.
            Progress is calculated automatically from stage weights; it cannot be typed in.
          </p>
        </CardHeader>
        <div className="divide-y divide-slate-100">
          {stages.map((s) => (
            <div key={s.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
              <div>
                <p className="font-semibold text-navy">
                  <span className="mr-2 text-xs text-slate-400">{String(s.position).padStart(2, "0")}</span>{s.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <StatusBadge value={s.status} map={STAGE_STATUS} />
                  <span>Weight {Number(s.weight)} ({s.status === "not_applicable" ? "excluded" : `${stageShare(s, stages).toFixed(1)}%`})</span>
                  <span>Updated {formatDate(s.updated_at)}</span>
                  {s.completed_at ? <span className="text-success">Completed {formatDate(s.completed_at)}</span> : null}
                </div>
                {editable ? (
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer font-semibold text-slate-500 hover:text-navy">Edit title / weight</summary>
                    <ActionForm action={configureStageAction} compact className="mt-2">
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="application_id" value={appId} />
                      <div className="flex flex-wrap gap-2">
                        <Input name="title" defaultValue={s.title} className="h-8 min-w-48 flex-1" />
                        <Input name="weight" type="number" step="0.5" min="0.5" max="100" defaultValue={Number(s.weight)} className="h-8 w-20" />
                        <Button size="sm" variant="outline">Save</Button>
                      </div>
                    </ActionForm>
                    <ActionForm action={deleteStageAction} compact confirm="Remove this stage from this application?" className="mt-2">
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="application_id" value={appId} />
                      <button className="font-semibold text-danger hover:underline">Remove stage</button>
                    </ActionForm>
                  </details>
                ) : null}
              </div>
              {editable ? (
                <ActionForm action={updateStageAction} compact>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="application_id" value={appId} />
                  <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                    <Select name="status" defaultValue={s.status} className="h-9">
                      {enumOptions(STAGE_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </Select>
                    <Textarea name="client_remarks" defaultValue={s.client_remarks ?? ""} rows={1} placeholder="Remarks for the client (optional)" className="min-h-9" />
                    <Button size="sm" className="h-9">Save</Button>
                  </div>
                </ActionForm>
              ) : (
                <p className="text-sm text-slate-600">{s.client_remarks ?? "—"}</p>
              )}
            </div>
          ))}
        </div>
      </Card>
      {editable ? (
        <Card>
          <CardHeader><CardTitle>Add a custom stage</CardTitle></CardHeader>
          <CardContent>
            <ActionForm action={addStageAction} resetOnSuccess>
              <input type="hidden" name="application_id" value={appId} />
              <div className="grid gap-3 sm:grid-cols-[2fr_100px_1fr_auto] sm:items-end">
                <Field label="Stage title" htmlFor="new-title"><Input id="new-title" name="title" required /></Field>
                <Field label="Weight" htmlFor="new-weight"><Input id="new-weight" name="weight" type="number" step="0.5" min="0.5" defaultValue={1} /></Field>
                <Field label="Insert after" htmlFor="new-after">
                  <Select id="new-after" name="after" defaultValue="">
                    <option value="">At the end</option>
                    {stages.map((s) => <option key={s.id} value={s.position}>{s.position}. {s.title}</option>)}
                  </Select>
                </Field>
                <Button type="submit" variant="brand">Add stage</Button>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
