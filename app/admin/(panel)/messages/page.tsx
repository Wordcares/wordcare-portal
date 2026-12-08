import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { canEditCases, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { toggleHandledAction } from "./actions";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const staff = await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase.from("contact_messages").select("*, clients(id, full_name, client_code)").order("is_handled").order("created_at", { ascending: false }).limit(200);
  const rows = data ?? [];
  return (
    <div>
      <PageHeader title="Messages" description="Messages sent through the website and client portal contact forms." />
      <Card>
        {rows.length === 0 ? <EmptyState icon={Inbox} title="No messages" /> : (
          <ul className="divide-y divide-slate-100">
            {rows.map((m) => (
              <li key={m.id} className={`flex flex-col gap-2 px-5 py-4 sm:flex-row ${m.is_handled ? "opacity-60" : ""}`}>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy">{m.subject || "(no subject)"}</p>
                    {m.is_handled ? <Badge tone="success">Handled</Badge> : <Badge tone="warning">New</Badge>}
                    {m.clients ? <Link href={`/admin/clients/${m.clients.id}`} className="text-xs font-semibold text-brand-600 hover:underline">Client {m.clients.client_code}</Link> : null}
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
                  <p className="mt-1 text-xs text-slate-500">{m.name} · {m.phone ?? "no phone"} · {m.email ?? "no email"} · {formatDateTime(m.created_at)}</p>
                </div>
                {canEditCases(staff) ? (
                  <ActionForm action={toggleHandledAction} compact>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="handled" value={m.is_handled ? "false" : "true"} />
                    <button className="text-sm font-semibold text-brand-600 hover:underline">{m.is_handled ? "Mark as new" : "Mark handled"}</button>
                  </ActionForm>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
