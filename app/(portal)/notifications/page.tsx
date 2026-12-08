import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { NotificationRow } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { markAllRead, markRead } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireClient();
  const { show } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(200);
  if (show === "unread") q = q.eq("is_read", false);
  const [{ data }, { data: apps }] = await Promise.all([q, supabase.from("applications").select("id, application_ref")]);
  const items = (data ?? []) as NotificationRow[];
  const refs = new Map((apps ?? []).map((a) => [a.id as string, a.application_ref as string]));

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Every update on your applications, newest first."
        actions={
          <>
            <Button asChild variant={show === "unread" ? "outline" : "default"} size="sm"><Link href="/notifications">All</Link></Button>
            <Button asChild variant={show === "unread" ? "default" : "outline"} size="sm"><Link href="/notifications?show=unread">Unread</Link></Button>
            <form action={markAllRead}><Button size="sm" variant="brand">Mark all as read</Button></form>
          </>
        }
      />
      <Card>
        {items.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => (
              <li key={n.id} className={`flex gap-4 px-5 py-4 ${n.is_read ? "" : "bg-brand-50/40"}`}>
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${n.is_read ? "bg-slate-300" : "bg-brand"}`} aria-label={n.is_read ? "Read" : "Unread"} />
                <div className="flex-1">
                  <p className="font-semibold text-navy">{n.title}</p>
                  {n.body ? <p className="mt-0.5 text-sm text-slate-600">{n.body}</p> : null}
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDateTime(n.created_at)}
                    {n.application_id ? (
                      <> · <Link className="font-semibold text-brand-600 hover:underline" href={`/applications/${n.application_id}/timeline`}>{refs.get(n.application_id) ?? "View application"}</Link></>
                    ) : null}
                  </p>
                </div>
                {!n.is_read ? (
                  <form action={markRead}>
                    <input type="hidden" name="id" value={n.id} />
                    <button className="text-xs font-semibold text-slate-500 hover:text-navy">Mark read</button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
