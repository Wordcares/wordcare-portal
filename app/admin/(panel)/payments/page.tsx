import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PAYMENT_STATUS, enumOptions } from "@/lib/labels";
import type { Payment, PaymentStatus } from "@/lib/types";
import { formatDate, formatMoney } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Payments" };

type Row = Payment & { applications: { application_ref: string; clients: { full_name: string } | null } | null };

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff();
  const { status: raw } = await searchParams;
  const status = (Object.keys(PAYMENT_STATUS) as PaymentStatus[]).find((s) => s === raw);
  const supabase = await createClient();
  let q = supabase.from("payments").select("*, applications(application_ref, clients(full_name))").order("created_at", { ascending: false }).limit(300);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  const rows = (data ?? []) as Row[];
  const due = rows.filter((r) => r.status !== "cancelled").reduce((s, r) => s + Number(r.outstanding), 0);
  const paid = rows.filter((r) => r.status !== "cancelled").reduce((s, r) => s + Number(r.amount_paid), 0);
  return (
    <div>
      <PageHeader title="Payments" description={`Collected ${formatMoney(paid)} · Outstanding ${formatMoney(due)} (in this list, mixed currencies not converted)`} />
      <Card className="mb-4 p-4">
        <form className="flex gap-3">
          <Select name="status" defaultValue={status ?? ""} className="max-w-xs">
            <option value="">All statuses</option>
            {enumOptions(PAYMENT_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
          <Button type="submit">Filter</Button>
        </form>
      </Card>
      <Card>
        {rows.length === 0 ? <EmptyState icon={Receipt} title="No payments" /> : (
          <Table>
            <THead><tr><TH>Invoice</TH><TH>Client</TH><TH>Description</TH><TH className="text-right">Total</TH><TH className="text-right">Paid</TH><TH className="text-right">Outstanding</TH><TH>Date</TH><TH>Status</TH></tr></THead>
            <TBody>
              {rows.map((p) => (
                <TR key={p.id}>
                  <TD className="font-semibold text-navy"><Link className="hover:underline" href={`/admin/applications/${p.application_id}?tab=payments`}>{p.invoice_no}</Link></TD>
                  <TD className="text-xs">{p.applications?.clients?.full_name}<span className="block text-slate-500">{p.applications?.application_ref}</span></TD>
                  <TD>{p.description}</TD>
                  <TD className="text-right tabular-nums">{formatMoney(p.total_fee, p.currency)}</TD>
                  <TD className="text-right tabular-nums">{formatMoney(p.amount_paid, p.currency)}</TD>
                  <TD className="text-right font-semibold tabular-nums">{formatMoney(p.outstanding, p.currency)}</TD>
                  <TD className="whitespace-nowrap text-xs">{formatDate(p.payment_date)}</TD>
                  <TD><StatusBadge value={p.status} map={PAYMENT_STATUS} /></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
