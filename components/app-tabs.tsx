"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AppTabs({ base, tabs }: { base: string; tabs: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <div className="-mx-1 flex gap-1 overflow-x-auto border-b border-slate-200 px-1">
      {tabs.map((t) => {
        const href = `${base}${t.href}`;
        const active = t.href === "" ? pathname === base : pathname.startsWith(href);
        return (
          <Link
            key={t.href}
            href={href}
            className={cn(
              "whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition",
              active ? "border-brand text-navy" : "border-transparent text-slate-500 hover:text-navy",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
