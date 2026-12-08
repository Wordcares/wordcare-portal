import { notFound } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Payment } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { PaymentTable } from "@/components/payment-table";

export default async function AppPaymentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await requireClient();
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("id, client_id").eq("id", id).maybeSingle();
  if (!app || app.client_id !== client.id) notFound();
  const { data } = await supabase.from("payments").select("*").eq("application_id", id).order("created_at", { ascending: false });
  return <Card><PaymentTable payments={(data ?? []) as Payment[]} /></Card>;
}
