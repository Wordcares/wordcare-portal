"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays, ClipboardList, CreditCard, FileInput, History, Inbox, KeyRound, LayoutDashboard, LogOut, Menu, Settings, Users, UserCog, Workflow, X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { STAFF_ROLE } from "@/lib/labels";
import type { StaffRole } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALL: StaffRole[] = ["super_admin", "admin", "application_manager", "counsellor", "finance", "viewer"];
const ADMINS: StaffRole[] = ["super_admin", "admin"];

const CASE_ROLES: StaffRole[] = ["super_admin", "admin", "application_manager", "counsellor"];

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, roles: ALL, exact: true },
  { href: "/admin/requests", label: "Applications Received", icon: FileInput, roles: CASE_ROLES },
  { href: "/admin/clients", label: "Clients", icon: Users, roles: ALL },
  { href: "/admin/applications", label: "Applications", icon: ClipboardList, roles: ALL },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarDays, roles: ALL },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, roles: ALL },
  { href: "/admin/messages", label: "Messages", icon: Inbox, roles: ALL },
  { href: "/admin/workflows", label: "Workflows", icon: Workflow, roles: ADMINS },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ADMINS },
  { href: "/admin/staff", label: "Employees", icon: UserCog, roles: ADMINS },
  { href: "/admin/audit", label: "Audit Log", icon: History, roles: ADMINS },
  { href: "/admin/account", label: "My Password", icon: KeyRound, roles: ALL },
];

export function AdminShell({ name, role, unreadMessages, newRequests, children }: { name: string; role: StaffRole; unreadMessages: number; newRequests: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const counts: Record<string, number> = { "/admin/messages": unreadMessages, "/admin/requests": newRequests };

  const links = (
    <nav className="flex flex-col gap-0.5">
      {nav.filter((n) => n.roles.includes(role)).map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition",
              active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white")}>
            <Icon className={cn("size-[18px]", active && "text-brand")} />
            <span className="flex-1">{label}</span>
            {counts[href] > 0 ? (
              <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{counts[href]}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-auto space-y-2 border-t border-white/10 pt-4">
      <p className="truncate text-sm font-semibold text-white">{name}</p>
      <p className="text-xs text-brand">{STAFF_ROLE[role].label}</p>
      <form action="/auth/logout?to=admin" method="post">
        <button className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white">
          <LogOut className="size-[18px]" /> Log out
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 overflow-y-auto bg-navy p-4 lg:flex">
        <div>
          <Logo light href="/admin" />
          <p className="mt-2 rounded-md bg-brand/20 px-2 py-0.5 text-center text-[10px] font-bold uppercase tracking-widest text-brand">Admin Portal</p>
        </div>
        {links}
        {footer}
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Logo href="/admin" />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-navy" aria-label="Open menu"><Menu className="size-6" /></button>
      </header>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col gap-6 overflow-y-auto bg-navy p-4">
            <div className="flex items-center justify-between">
              <Logo light href="/admin" />
              <button onClick={() => setOpen(false)} className="text-white" aria-label="Close menu"><X className="size-6" /></button>
            </div>
            {links}
            {footer}
          </div>
        </div>
      ) : null}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
    </div>
  );
}
