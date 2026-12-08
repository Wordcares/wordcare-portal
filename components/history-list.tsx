import { History } from "lucide-react";
import type { AppEvent } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/ui/misc";

export function HistoryList({ events, showInternal = false }: { events: AppEvent[]; showInternal?: boolean }) {
  if (events.length === 0) return <EmptyState icon={History} title="No history yet" />;
  return (
    <ul className="divide-y divide-slate-100">
      {events.map((e) => (
        <li key={e.id} className="flex gap-3 py-3 text-sm">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-navy/40" />
          <div className="flex-1">
            <p className="font-medium text-navy">
              {e.title}
              {showInternal && !e.visible_to_client ? <span className="ml-2 text-xs text-slate-400">(internal)</span> : null}
            </p>
            {e.details ? <p className="text-slate-600">{e.details}</p> : null}
          </div>
          <time className="shrink-0 text-xs text-slate-400">{formatDateTime(e.created_at)}</time>
        </li>
      ))}
    </ul>
  );
}
