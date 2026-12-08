import { Receipt } from "lucide-react";
import { PAYMENT_STATUS } from "@/lib/labels";
import type { Payment } from "@/lib/types";
import { formatDate, formatMoney } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export function PaymentTable({ payments, refs, staffView = false }: { payments: Payment[]; refs?: Map<string, string>; staffView?: boolean }) {
  if (payments.length === 0) return <EmptyState icon={Receipt} title="No payment records" />;
  const totals = payments.reduce(
    (t, p) => (p.status === "cancelled" ? t : { fee: t.fee + Number(p.total_fee), paid: t.paid + Number(p.amount_paid), due: t.due + Number(p.outstanding) }),
    { fee: 0, paid: 0, due: 0 },
  );
  const currency = payments[0]?.currency ?? "PKR";
  return (
    <>
      <div className="grid gap-3 p-5 sm:grid-cols-3">
        <Total label="Total fees" value={formatMoney(totals.fee, currency)} />
        <Total label="Paid" value={formatMoney(totals.paid, currency)} tone="text-success" />
        <Total label="Outstanding balance" value={formatMoney(totals.due, currency)} tone={totals.due > 0 ? "text-danger" : "text-navy"} />
      </div>
      <Table>
        <THead>
          <tr>
            <TH>Invoice</TH><TH>Description</TH><TH className="text-right">Total fee</TH><TH className="text-right">Paid</TH>
            <TH className="text-right">Outstanding</TH><TH>Payment date</TH><TH>Method</TH><TH>Receipt</TH><TH>Status</TH>
          </tr>
        </THead>
        <TBody>
          {payments.map((p) => (
            <TR key={p.id}>
              <TD className="whitespace-nowrap font-semibold text-navy">
                {p.invoice_no}
                {refs?.get(p.application_id) ? <span className="block text-xs font-normal text-slate-400">{refs.get(p.application_id)}</span> : null}
              </TD>
              <TD>{p.description}</TD>
              <TD className="text-right tabular-nums">{formatMoney(p.total_fee, p.currency)}</TD>
              <TD className="text-right tabular-nums">{formatMoney(p.amount_paid, p.currency)}</TD>
              <TD className="text-right tabular-nums font-semibold">{formatMoney(p.outstanding, p.currency)}</TD>
              <TD className="whitespace-nowrap">{formatDate(p.payment_date)}</TD>
              <TD>{p.payment_method ?? "—"}</TD>
              <TD className="whitespace-nowrap">
                {p.receipt_no ?? "—"}
                {p.receipt_path && (p.receipt_approved || staffView) ? (
                  <a href={`/api/files/receipt/${p.id}`} className="ml-2 text-xs font-semibold text-brand-600 hover:underline">Download</a>
                ) : null}
              </TD>
              <TD><StatusBadge value={p.status} map={PAYMENT_STATUS} /></TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </>
  );
}

function Total({ label, value, tone = "text-navy" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-surface p-4">
      <p className={`text-xl font-bold ${tone}`}>{value}</p>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}
