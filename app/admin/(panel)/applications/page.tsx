import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Search } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { referenceData, staffNames } from "@/lib/queries";
import { APP_STATUS, CATEGORY, enumOptions } from "@/lib/labels";
import type { AppCategory, AppStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Applications" };

type Row = {
  id: string; application_ref: string; category: AppCategory; status: AppStatus; country_code: string | null;
  institution: string | null; program: string | null; intake_date: string | null; manager_id: string | null; updated_at: string;
  clients: { id: string; full_name: string; client_code: string } | null;
  subcategories: { name: string } | null;
};

export default async function AdminApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const supabase = await createClient();
  const category = (["study", "immigration", "visit"] as const).find((c) => c === sp.category);
  const status = (Object.keys(APP_STATUS) as AppStatus[]).find((s) => s === sp.status);
  const country = /^[A-Z]{2}$/.test(sp.country ?? "") ? sp.country : undefined;
  const manager = /^[0-9a-f-]{36}$/i.test(sp.manager ?? "") ? sp.manager : sp.manager === "me" ? staff.id : undefined;
  const q = (sp.q ?? "").replace(/[^\p{L}\p{N}\- ]/gu, "").trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = 30;

  let attentionIds: string[] | null = null;
  if (sp.attention) {
    const { data } = await supabase.from("application_stages").select("application_id").eq("status", "action_required");
    attentionIds = [...new Set((data ?? []).map((r) => r.application_id as string))];
  }

  let query = supabase
    .from("applications")
    .select("id, application_ref, category, status, country_code, institution, program, intake_date, manager_id, updated_at, clients!inner(id, full_name, client_code), subcategories(name)", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (category) query = query.eq("category", category);
  if (status === "completed") query = query.in("status", ["completed", "approved"]);
  else if (status === "active") query = query.in("status", ["active", "on_hold"]);
  else if (status) query = query.eq("status", status);
  if (country) query = query.eq("country_code", country);
  if (manager) query = query.eq("manager_id", manager);
  if (attentionIds) query = query.in("id", attentionIds.length ? attentionIds : ["00000000-0000-0000-0000-000000000000"]);
  if (q) query = query.or(`application_ref.ilike.%${q}%,institution.ilike.%${q}%,program.ilike.%${q}%`);

  const [{ data, count }, ref, { data: staffList }] = await Promise.all([
    query, referenceData(), supabase.from("staff").select("id, full_name").eq("is_active", true).order("full_name"),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const ids = rows.map((r) => r.id);
  const { data: prog } = ids.length ? await supabase.from("application_progress").select("application_id, percent").in("application_id", ids) : { data: [] };
  const pct = new Map((prog ?? []).map((p) => [p.application_id as string, Number(p.percent)]));
  const names = await staffNames(rows.map((r) => r.manager_id));
  const countryName = new Map(ref.countries.map((c) => [c.code, c.name]));
  const pages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  const qs = (p: number) => `?${new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;

  return (
    <div>
      <PageHeader title="Applications" description={`${count ?? 0} applications${sp.attention ? " needing attention" : ""}`} />
      <Card className="mb-4 p-4">
        <form className="grid gap-3 md:grid-cols-3 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
            <Input name="q" defaultValue={q} placeholder="Application ID, university, employer, program" className="pl-9" />
          </div>
          <Select name="category" defaultValue={category ?? ""}>
            <option value="">All categories</option>
            {(Object.keys(CATEGORY) as AppCategory[]).map((c) => <option key={c} value={c}>{CATEGORY[c].short}</option>)}
          </Select>
          <Select name="status" defaultValue={status ?? ""}>
            <option value="">All statuses</option>
            {enumOptions(APP_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
          <Select name="country" defaultValue={country ?? ""}>
            <option value="">All countries</option>
            {ref.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </Select>
          <Select name="manager" defaultValue={sp.manager ?? ""}>
            <option value="">All managers</option>
            <option value="me">Assigned to me</option>
            {(staffList ?? []).map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </Select>
          <Button type="submit">Filter</Button>
        </form>
      </Card>
      <Card>
        {rows.length === 0 ? <EmptyState icon={ClipboardList} title="No applications found" /> : (
          <Table>
            <THead><tr><TH>Application</TH><TH>Client</TH><TH>Category</TH><TH>Country</TH><TH>Institution / Program</TH><TH>Manager</TH><TH>Progress</TH><TH>Status</TH><TH>Updated</TH></tr></THead>
            <TBody>
              {rows.map((r) => (
                <TR key={r.id}>
                  <TD><Link className="font-semibold text-navy hover:underline" href={`/admin/applications/${r.id}`}>{r.application_ref}</Link></TD>
                  <TD className="text-xs"><Link className="font-semibold hover:underline" href={`/admin/clients/${r.clients?.id}`}>{r.clients?.full_name}</Link><span className="block text-slate-500">{r.clients?.client_code}</span></TD>
                  <TD className="text-xs">{CATEGORY[r.category].short}<span className="block text-slate-500">{r.subcategories?.name}</span></TD>
                  <TD className="text-xs">{countryName.get(r.country_code ?? "") ?? "—"}</TD>
                  <TD className="text-xs">{r.institution ?? "—"}<span className="block text-slate-500">{r.program}</span></TD>
                  <TD className="text-xs">{names.get(r.manager_id ?? "") ?? "—"}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${pct.get(r.id) ?? 0}%` }} /></div>
                      <span className="text-xs font-semibold tabular-nums">{pct.get(r.id) ?? 0}%</span>
                    </div>
                  </TD>
                  <TD><StatusBadge value={r.status} map={APP_STATUS} /></TD>
                  <TD className="whitespace-nowrap text-xs">{formatDate(r.updated_at)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
      {pages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-slate-500">Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 ? <Button asChild variant="outline" size="sm"><Link href={qs(page - 1)}>Previous</Link></Button> : null}
            {page < pages ? <Button asChild variant="outline" size="sm"><Link href={qs(page + 1)}>Next</Link></Button> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
