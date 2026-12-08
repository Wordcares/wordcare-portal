import { createClient } from "@/lib/supabase/server";
import { PAYMENT_STATUS, enumOptions } from "@/lib/labels";
import type { Payment } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { ActionForm } from "@/components/action-form";
import { PaymentTable } from "@/components/payment-table";
import { deletePaymentAction, savePaymentAction, uploadReceiptAction } from "../../actions";

function PaymentFields({ p }: { p?: Payment }) {
  const k = p?.id ?? "new";
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Invoice number *" htmlFor={`in-${k}`}><Input id={`in-${k}`} name="invoice_no" required defaultValue={p?.invoice_no ?? ""} /></Field>
      <Field label="Description *" htmlFor={`de-${k}`} className="lg:col-span-2"><Input id={`de-${k}`} name="description" required defaultValue={p?.description ?? ""} placeholder="e.g. Registration fee" /></Field>
      <Field label="Currency" htmlFor={`cu-${k}`}><Input id={`cu-${k}`} name="currency" defaultValue={p?.currency ?? "PKR"} maxLength={3} /></Field>
      <Field label="Total fee" htmlFor={`tf-${k}`}><Input id={`tf-${k}`} name="total_fee" type="number" step="0.01" min="0" defaultValue={p ? Number(p.total_fee) : ""} /></Field>
      <Field label="Amount paid" htmlFor={`ap-${k}`}><Input id={`ap-${k}`} name="amount_paid" type="number" step="0.01" min="0" defaultValue={p ? Number(p.amount_paid) : 0} /></Field>
      <Field label="Payment date" htmlFor={`pd-${k}`}><Input id={`pd-${k}`} name="payment_date" type="date" defaultValue={p?.payment_date ?? ""} /></Field>
      <Field label="Method" htmlFor={`pm-${k}`}>
        <Select id={`pm-${k}`} name="payment_method" defaultValue={p?.payment_method ?? ""}>
          <option value="">—</option>
          {["Cash", "Bank transfer", "Cheque", "Card", "JazzCash", "Easypaisa", "Other"].map((m) => <option key={m}>{m}</option>)}
        </Select>
      </Field>
      <Field label="Receipt number" htmlFor={`rn-${k}`}><Input id={`rn-${k}`} name="receipt_no" defaultValue={p?.receipt_no ?? ""} /></Field>
      <Field label="Status" htmlFor={`ps-${k}`}>
        <Select id={`ps-${k}`} name="status" defaultValue={p?.status ?? "pending"}>
          {enumOptions(PAYMENT_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <div className="flex items-end"><Checkbox name="receipt_approved" label="Receipt visible to client" defaultChecked={p?.receipt_approved} /></div>
    </div>
  );
}

export async function PaymentsSection({ appId, clientId, editable, canDelete }: { appId: string; clientId: string; editable: boolean; canDelete: boolean }) {
  const supabase = await createClient();
  const { data } = await supabase.from("payments").select("*").eq("application_id", appId).order("created_at", { ascending: false });
  const items = (data ?? []) as Payment[];
  return (
    <div className="space-y-6">
      <Card><PaymentTable payments={items} staffView /></Card>
      {!editable ? <p className="text-sm text-slate-500">Only finance staff and admins can add or edit payments.</p> : (
        <>
          <Card>
            <CardHeader><CardTitle>Add payment / invoice</CardTitle></CardHeader>
            <CardContent>
              <ActionForm action={savePaymentAction} resetOnSuccess>
                <input type="hidden" name="application_id" value={appId} />
                <PaymentFields />
                <Button type="submit" variant="brand" className="mt-4">Add payment</Button>
              </ActionForm>
            </CardContent>
          </Card>
          {items.map((p) => (
            <Card key={p.id}>
              <CardHeader><CardTitle>Edit {p.invoice_no}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <ActionForm action={savePaymentAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="application_id" value={appId} />
                  <PaymentFields p={p} />
                  <Button size="sm" className="mt-3">Save</Button>
                </ActionForm>
                <ActionForm action={uploadReceiptAction} compact>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="application_id" value={appId} />
                  <input type="hidden" name="client_id" value={clientId} />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium text-slate-600">Receipt file:</span>
                    <input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png,.webp" className="text-xs" />
                    <Button size="sm" variant="outline">Upload receipt</Button>
                  </div>
                </ActionForm>
                {canDelete ? (
                  <ActionForm action={deletePaymentAction} compact confirm="Delete this payment record?">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="application_id" value={appId} />
                    <button className="text-xs font-semibold text-danger hover:underline">Delete record</button>
                  </ActionForm>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}
