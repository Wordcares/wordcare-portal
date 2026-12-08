"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bell, CalendarDays, CreditCard, FolderOpen, KeyRound, LayoutDashboard, LogOut, MessageSquare, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "My Applications", icon: FolderOpen },
  { href: "/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/support", label: "Contact Wordcare", icon: MessageSquare },
  { href: "/account", label: "Change Password", icon: KeyRound },
];

export function PortalShell({
  name, code, photo, unread, children,
}: { name: string; code: string; photo: string | null; unread: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <nav className="flex flex-col gap-1">
      {nav.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon className={cn("size-5", active && "text-brand")} />
            <span className="flex-1">{label}</span>
            {href === "/notifications" && unread > 0 ? (
              <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{unread}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-auto space-y-3 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3">
        <Avatar name={name} src={photo} size={40} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{name}</p>
          <p className="text-xs text-white/60">{code}</p>
        </div>
      </div>
      <form action="/auth/logout" method="post">
        <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white">
          <LogOut className="size-5" /> Log out
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-72">
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col gap-6 bg-navy p-5 lg:flex">
        <Logo light href="/dashboard" />
        {links}
        {footer}
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Logo href="/dashboard" />
        <div className="flex items-center gap-1">
          <Link href="/notifications" className="relative rounded-lg p-2 text-navy" aria-label="Notifications">
            <Bell className="size-5" />
            {unread > 0 ? <span className="absolute right-1 top-1 size-2.5 rounded-full bg-brand" /> : null}
          </Link>
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-navy" aria-label="Open menu">
            <Menu className="size-6" />
          </button>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 bg-navy p-5">
            <div className="flex items-center justify-between">
              <Logo light href="/dashboard" />
              <button onClick={() => setOpen(false)} className="text-white" aria-label="Close menu"><X className="size-6" /></button>
            </div>
            {links}
            {footer}
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">{children}</main>
    </div>
  );
}
