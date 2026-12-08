import { createClient } from "@/lib/supabase/server";
import { staffNames } from "@/lib/queries";
import type { AppEvent } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { ActionForm } from "@/components/action-form";
import { HistoryList } from "@/components/history-list";
import { addNoteAction } from "../../actions";

export async function NotesSection({ appId, editable }: { appId: string; editable: boolean }) {
  const supabase = await createClient();
  const [{ data: notes }, { data: events }] = await Promise.all([
    supabase.from("application_notes").select("*").eq("application_id", appId).order("created_at", { ascending: false }),
    supabase.from("application_events").select("*").eq("application_id", appId).order("created_at", { ascending: false }).limit(300),
  ]);
  const names = await staffNames((notes ?? []).map((n) => n.author_id as string));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Internal notes</CardTitle><p className="text-sm text-slate-500">Staff only. Never shown to the client.</p></CardHeader>
        <CardContent className="space-y-4">
          {editable ? (
            <ActionForm action={addNoteAction} resetOnSuccess>
              <input type="hidden" name="application_id" value={appId} />
              <Textarea name="note" rows={3} placeholder="Write an internal note…" required />
              <Button size="sm" className="mt-2">Add note</Button>
            </ActionForm>
          ) : null}
          {(notes ?? []).length === 0 ? <EmptyState title="No notes yet" /> : (
            <ul className="space-y-3">
              {(notes ?? []).map((n) => (
                <li key={n.id as string} className="rounded-xl bg-amber-50 p-3 text-sm">
                  <p className="whitespace-pre-line text-slate-700">{n.note as string}</p>
                  <p className="mt-1 text-xs text-slate-500">{names.get(n.author_id as string) ?? "Staff"} · {formatDateTime(n.created_at as string)}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Complete history</CardTitle></CardHeader>
        <CardContent><HistoryList events={(events ?? []) as AppEvent[]} showInternal /></CardContent>
      </Card>
    </div>
  );
}
