import { notFound } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { getApplication } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { AppEvent } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StageTimeline } from "@/components/timeline";
import { HistoryList } from "@/components/history-list";

export default async function TimelinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await requireClient();
  const data = await getApplication(id);
  if (!data || data.app.client_id !== client.id) notFound();
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("application_events")
    .select("*")
    .eq("application_id", id)
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader><CardTitle>Application timeline</CardTitle></CardHeader>
        <CardContent><StageTimeline stages={data.stages} /></CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader><CardTitle>Complete history</CardTitle></CardHeader>
        <CardContent><HistoryList events={(events ?? []) as AppEvent[]} /></CardContent>
      </Card>
    </div>
  );
}
