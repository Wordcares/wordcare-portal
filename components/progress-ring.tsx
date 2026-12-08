import { cn } from "@/lib/utils";

export function ProgressRing({
  percent,
  size = 200,
  stroke = 16,
  label = "Application completed",
  className,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
  className?: string;
}) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - p / 100);
  const color = p >= 100 ? "var(--color-success)" : "var(--color-brand)";
  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${p}% ${label}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-navy-50)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-bold text-navy" style={{ fontSize: size / 4.6 }}>
          {p}%
        </span>
        <span className="mt-1 max-w-[70%] text-[10px] font-semibold uppercase tracking-widest text-slate-500" style={{ fontSize: Math.max(9, size / 22) }}>
          {label}
        </span>
      </div>
    </div>
  );
}
