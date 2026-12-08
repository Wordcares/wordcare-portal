import { APP_STATUS, enumOptions } from "@/lib/labels";
import type { Application, Country, Subcategory } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/action-form";
import { ApplicationFields } from "../../application-fields";
import { deleteApplicationAction, updateApplicationAction } from "../../actions";

export function DetailsSection({
  app, editable, canDelete, ref_, staff,
}: {
  app: Application;
  editable: boolean;
  canDelete: boolean;
  ref_: { countries: Country[]; subcategories: Subcategory[] };
  staff: { id: string; full_name: string }[];
}) {
  if (!editable) return <Card><CardContent className="py-6 text-sm text-slate-600">You have read-only access to this application.</CardContent></Card>;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Application details &amp; status</CardTitle></CardHeader>
        <CardContent>
          <ActionForm action={updateApplicationAction}>
            <input type="hidden" name="id" value={app.id} />
            <div className="space-y-4">
              <ApplicationFields countries={ref_.countries} subcategories={ref_.subcategories} staff={staff} initial={app} categoryLocked />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Overall application status" htmlFor="status" hint="Refused, withdrawn and cancelled are shown to the client as the actual status.">
                  <Select id="status" name="status" defaultValue={app.status}>
                    {enumOptions(APP_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                </Field>
                <Field label="Status note (visible to client)" htmlFor="status_note">
                  <Textarea id="status_note" name="status_note" rows={2} defaultValue={app.status_note ?? ""} />
                </Field>
              </div>
              <Button type="submit">Save application</Button>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
      {canDelete ? (
        <Card className="border-danger/30">
          <CardHeader><CardTitle className="text-danger">Delete application</CardTitle></CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-slate-600">Permanently deletes this application with its stages, documents, appointments and payments. Prefer setting the status to Cancelled.</p>
            <ActionForm action={deleteApplicationAction} confirm="Permanently delete this application and all its records?">
              <input type="hidden" name="id" value={app.id} />
              <input type="hidden" name="client_id" value={app.client_id} />
              <Button variant="danger">Delete permanently</Button>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
