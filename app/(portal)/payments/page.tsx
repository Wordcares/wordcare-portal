import type { Metadata } from "next";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Payment } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { PaymentTable } from "@/components/payment-table";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage() {
  await requireClient();
  const supabase = await createClient();
  const [{ data }, { data: apps }] = await Promise.all([
    supabase.from("payments").select("*").order("created_at", { ascending: false }),
    supabase.from("applications").select("id, application_ref"),
  ]);
  return (
    <div>
      <PageHeader title="Payments" description="Your invoices, payments and approved receipts." />
      <Card>
        <PaymentTable payments={(data ?? []) as Payment[]} refs={new Map((apps ?? []).map((a) => [a.id as string, a.application_ref as string]))} />
      </Card>
    </div>
  );
}
