import type { Metadata } from "next";
import Link from "next/link";
import { FileInput } from "lucide-react";
import { CASE_EDITORS, requireStaff } from "@/lib/auth";
import { FORMS, PASSPORT_STATUS } from "@/lib/application-form";
import { CATEGORY, REQUEST_STATUS, enumOptions } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationRequest } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";
import { applicantLink, CATEGORY_ORDER, isCategory } from "@/lib/whatsapp";
import { ActionForm } from "@/components/action-form";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/form";
import { Alert, DetailList, EmptyState, PageHeader } from "@/components/ui/misc";
import { updateRequestStatusAction } from "./actions";

export const metadata: Metadata = { title: "Applications received" };

const PAGE_SIZE = 50;

function answers(r: ApplicationRequest) {
  return [
    { label: "Email", value: r.email },
    { label: "City", value: r.city },
    { label: "Nationality", value: r.nationality },
    { label: "Passport", value: PASSPORT_STATUS[r.passport_status] },
    { label: "Refused a visa before", value: r.previous_refusal ? "Yes" : "No" },
    ...FORMS[r.category].questions.map((q) => ({ label: q.label, value: r.details[q.name] === undefined ? "" : String(r.details[q.name]) })),
  ];
}

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  await requireStaff(CASE_EDITORS);
  const sp = await searchParams;
  const category = isCategory(sp.category) ? sp.category : null;
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const supabase = await createClient();
  let q = supabase.from("application_requests").select("*", { count: "exact" })
    .order("status").order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (category) q = q.eq("category", category);
  const { data, count, error } = await q;
  const rows = (data ?? []) as ApplicationRequest[];
  const href = (p: number) => `?${new URLSearchParams({ ...(category ? { category } : {}), page: String(p) })}`;

  return (
    <div>
      <PageHeader title="Applications received" description="Study, visit and immigration forms sent from the website. New ones are listed first." />
      <nav className="mb-4 flex flex-wrap gap-2">
        {[null, ...CATEGORY_ORDER].map((c) => (
          <Link key={c ?? "all"} href={c ? `?category=${c}` : "/admin/requests"}
            className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", c === category ? "bg-navy text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-navy")}>
            {c ? CATEGORY[c].short : "All"}
          </Link>
        ))}
      </nav>
      {error ? <Alert tone="error">The list could not be loaded. If the forms were just installed, run supabase/migrations/0004_application_requests.sql in Supabase first.</Alert> : (
        <Card>
          {rows.length === 0 ? <EmptyState icon={FileInput} title="No applications here yet" /> : (
            <ul className="divide-y divide-slate-100">
              {rows.map((r) => (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-navy">{r.full_name}</p>
                        <StatusBadge value={r.status} map={REQUEST_STATUS} />
                        <Badge tone="info">{CATEGORY[r.category].short}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">{r.service} · {r.destination}</p>
                      <p className="mt-1 text-xs text-slate-500">{r.reference} · {formatDateTime(r.created_at)} · {r.phone}</p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      <Button asChild size="sm" variant="outline">
                        <a href={applicantLink(r.phone, `Assalam o Alaikum ${r.full_name}, this is Wordcare about your application ${r.reference}.`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="text-whatsapp" /> WhatsApp</a>
                      </Button>
                      {r.status !== "registered" ? <Button asChild size="sm" variant="outline"><Link href={`/admin/clients/new?request=${r.id}`}>Register client</Link></Button> : null}
                      <ActionForm action={updateRequestStatusAction} compact>
                        <input type="hidden" name="id" value={r.id} />
                        <span className="flex gap-2">
                          <Select key={r.status} name="status" defaultValue={r.status} aria-label={`Status of ${r.reference}`} className="h-8 w-32 text-xs">
                            {enumOptions(REQUEST_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </Select>
                          <Button size="sm">Save</Button>
                        </span>
                      </ActionForm>
                    </div>
                  </div>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-600">All answers</summary>
                    <div className="mt-3 rounded-xl bg-surface p-4">
                      <DetailList items={answers(r)} />
                      {r.message ? <p className="mt-4 whitespace-pre-line break-words border-t border-slate-200 pt-3 text-sm text-slate-700">{r.message}</p> : null}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      <div className="mt-4 flex gap-2">
        {page > 1 ? <Button asChild size="sm" variant="outline"><Link href={href(page - 1)}>Previous</Link></Button> : null}
        {(count ?? 0) > page * PAGE_SIZE ? <Button asChild size="sm" variant="outline"><Link href={href(page + 1)}>Next</Link></Button> : null}
      </div>
    </div>
  );
}
