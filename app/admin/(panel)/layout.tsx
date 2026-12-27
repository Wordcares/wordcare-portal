import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminShell } from "./admin-shell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Wordcare Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const supabase = await createClient();
  const [messages, requests] = await Promise.all([
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_handled", false),
    supabase.from("application_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  return (
    <AdminShell name={staff.full_name} role={staff.role} unreadMessages={messages.count ?? 0} newRequests={requests.count ?? 0}>
      {children}
    </AdminShell>
  );
}
