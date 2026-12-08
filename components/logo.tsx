import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ light = false, href = "/", className }: { light?: boolean; href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)} aria-label="Wordcare Immigration & Education">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden>
        <rect width="36" height="36" rx="10" fill={light ? "#ffffff" : "#102C50"} />
        <path d="M8 11l4.2 14L18 14l5.8 11L28 11" fill="none" stroke="#F28C28" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="leading-tight">
        <span className={cn("block text-lg font-extrabold tracking-tight", light ? "text-white" : "text-navy")}>Wordcare</span>
        <span className={cn("block text-[10px] font-semibold uppercase tracking-[0.18em]", light ? "text-white/70" : "text-brand-600")}>
          Immigration &amp; Education
        </span>
      </span>
    </Link>
  );
}
