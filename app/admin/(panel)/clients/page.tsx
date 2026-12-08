import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";
import { requireStaff, canEditCases } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { referenceData, staffNames } from "@/lib/queries";
import { hashPassport, isPlausiblePassport, maskPassport, normalizePassport } from "@/lib/passport";
import { CATEGORY } from "@/lib/labels";
import type { AppCategory } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Clients" };

type Row = {
  id: string; client_code: string; full_name: string; phone: string | null; email: string | null; passport_last4: string | null;
  is_active: boolean; auth_user_id: string | null; counsellor_id: string | null; created_at: string;
  applications: { category: AppCategory; country_code: string | null }[];
};

export default async function ClientsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const q = (sp.q ?? "").replace(/[^\p{L}\p{N}@.+\- ]/gu, "").trim().slice(0, 60);
  const category = (["study", "immigration", "visit"] as const).find((c) => c === sp.category);
  const country = /^[A-Z]{2}$/.test(sp.country ?? "") ? sp.country : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = 25;

  const supabase = await createClient();
  const join = category || country ? "applications!inner(category, country_code)" : "applications(category, country_code)";
  let query = supabase
    .from("clients")
    .select(`id, client_code, full_name, phone, email, passport_last4, is_active, auth_user_id, counsellor_id, created_at, ${join}`, { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (category) query = query.eq("applications.category", category);
  if (country) query = query.eq("applications.country_code", country);
  if (sp.status === "inactive") query = query.eq("is_active", false);
  if (sp.status === "active") query = query.eq("is_active", true);
  if (q) {
    const conds = [`full_name.ilike.%${q}%`, `client_code.ilike.%${q}%`, `phone.ilike.%${q}%`, `email.ilike.%${q}%`];
    const passport = normalizePassport(q);
    if (isPlausiblePassport(passport)) conds.push(`passport_hash.eq.${hashPassport(passport)}`);
    query = query.or(conds.join(","));
  }
  const [{ data, count }, ref] = await Promise.all([query, referenceData()]);
  const rows = (data ?? []) as unknown as Row[];
  const names = await staffNames(rows.map((r) => r.counsellor_id));
  const pages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `?${u.toString()}`;
  };

  return (
    <div>
      <PageHeader
        title="Clients"
        description={`${count ?? 0} clients`}
        actions={canEditCases(staff) ? <Button asChild variant="brand"><Link href="/admin/clients/new"><Plus /> Register client</Link></Button> : null}
      />
      <Card className="mb-4 p-4">
        <form className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
            <Input name="q" defaultValue={q} placeholder="Name, client ID, phone, email or full passport number" className="pl-9" />
          </div>
          <Select name="category" defaultValue={category ?? ""}>
            <option value="">All categories</option>
            {(Object.keys(CATEGORY) as AppCategory[]).map((c) => <option key={c} value={c}>{CATEGORY[c].short}</option>)}
          </Select>
          <Select name="country" defaultValue={country ?? ""}>
            <option value="">All countries</option>
            {ref.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </Select>
          <Select name="status" defaultValue={sp.status ?? ""}>
            <option value="">Active & inactive</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </Select>
          <Button type="submit">Search</Button>
        </form>
      </Card>
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No clients found" />
        ) : (
          <Table>
            <THead>
              <tr><TH>Client</TH><TH>Passport</TH><TH>Contact</TH><TH>Applications</TH><TH>Counsellor</TH><TH>Portal</TH><TH>Registered</TH></tr>
            </THead>
            <TBody>
              {rows.map((r) => (
                <TR key={r.id}>
                  <TD>
                    <Link href={`/admin/clients/${r.id}`} className="font-semibold text-navy hover:underline">{r.full_name}</Link>
                    <span className="block text-xs text-slate-500">{r.client_code}</span>
                  </TD>
                  <TD className="font-mono text-xs">{maskPassport(r.passport_last4)}</TD>
                  <TD className="text-xs">{r.phone ?? "—"}<span className="block text-slate-500">{r.email ?? ""}</span></TD>
                  <TD className="text-xs">
                    {r.applications.length === 0 ? "—" : r.applications.map((a, i) => (
                      <span key={i} className="mr-1 inline-block rounded bg-navy-50 px-1.5 py-0.5 font-semibold text-navy">{CATEGORY[a.category].short}{a.country_code ? ` · ${a.country_code}` : ""}</span>
                    ))}
                  </TD>
                  <TD className="text-xs">{names.get(r.counsellor_id ?? "") ?? "—"}</TD>
                  <TD>
                    {!r.is_active ? <Badge tone="danger">Inactive</Badge> : r.auth_user_id ? <Badge tone="success">Enabled</Badge> : <Badge tone="pending">No login</Badge>}
                  </TD>
                  <TD className="whitespace-nowrap text-xs">{formatDate(r.created_at)}</TD>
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
