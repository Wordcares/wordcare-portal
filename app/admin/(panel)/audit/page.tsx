import type { Metadata } from "next";
import Link from "next/link";
import { ADMINS, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { staffNames } from "@/lib/queries";
import { formatDateTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Audit Log" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string; entity?: string }> }) {
  await requireStaff(ADMINS);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("audit_log").select("*", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * 50, page * 50 - 1);
  if (sp.entity && /^[a-z_]+$/.test(sp.entity)) q = q.eq("entity", sp.entity);
  const { data, count } = await q;
  const rows = data ?? [];
  const names = await staffNames(rows.map((r) => r.actor_id as string));
  const summary = (d: Record<string, unknown> | null) => {
    if (!d) return "";
    const changed = (d.changed ?? null) as Record<string, unknown> | null;
    if (changed) return Object.entries(changed).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join(" · ").slice(0, 240);
    if (typeof d.fields === "string") return d.fields;
    return "";
  };
  return (
    <div>
      <PageHeader title="Audit Log" description={`Every change made by staff (${count ?? 0} entries). Passport numbers are never written here.`} />
      <Card>
        <Table>
          <THead><tr><TH>When</TH><TH>Who</TH><TH>Action</TH><TH>Record</TH><TH>Changes</TH></tr></THead>
          <TBody>
            {rows.map((r) => (
              <TR key={r.id as number}>
                <TD className="whitespace-nowrap text-xs">{formatDateTime(r.created_at as string)}</TD>
                <TD className="text-xs">{names.get(r.actor_id as string) ?? (r.actor_id ? "Client / system" : "System")}</TD>
                <TD className="text-xs font-semibold uppercase">{r.action as string}</TD>
                <TD className="text-xs"><Link className="hover:underline" href={`?entity=${r.entity}`}>{r.entity as string}</Link></TD>
                <TD className="max-w-xl break-words text-xs text-slate-600">{summary(r.details as Record<string, unknown> | null)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
      <div className="mt-4 flex gap-2">
        {page > 1 ? <Button asChild size="sm" variant="outline"><Link href={`?page=${page - 1}${sp.entity ? `&entity=${sp.entity}` : ""}`}>Newer</Link></Button> : null}
        {(count ?? 0) > page * 50 ? <Button asChild size="sm" variant="outline"><Link href={`?page=${page + 1}${sp.entity ? `&entity=${sp.entity}` : ""}`}>Older</Link></Button> : null}
      </div>
    </div>
  );
}
