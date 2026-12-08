import { cn } from "@/lib/utils";
import { toneClasses, toneDot, type Tone } from "@/lib/labels";

export function Badge({ tone = "info", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        toneClasses[tone],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", toneDot[tone])} aria-hidden />
      {children}
    </span>
  );
}

export function StatusBadge<T extends string>({
  value,
  map,
}: {
  value: T;
  map: Record<T, { label: string; tone: Tone }>;
}) {
  const meta = map[value];
  return <Badge tone={meta?.tone ?? "pending"}>{meta?.label ?? value}</Badge>;
}
