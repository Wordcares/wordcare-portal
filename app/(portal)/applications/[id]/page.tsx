import { notFound } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { getApplication, staffNames } from "@/lib/queries";
import { calculateProgress } from "@/lib/progress";
import { APP_STATUS, CATEGORY, STAGE_STATUS } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, DetailList } from "@/components/ui/misc";
import { ProgressRing } from "@/components/progress-ring";
import { ProgressBreakdown } from "@/components/progress-breakdown";

export default async function ApplicationOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await requireClient();
  const data = await getApplication(id);
  if (!data || data.app.client_id !== client.id) notFound();
  const { app, stages } = data;
  const progress = calculateProgress(stages);
  const names = await staffNames([app.manager_id, app.counsellor_id]);
  const current = stages.find((s) => ["action_required", "in_progress", "on_hold"].includes(s.status));
  const actions = stages.filter((s) => s.status === "action_required");
  const negative = ["refused", "withdrawn", "cancelled"].includes(app.status);

  return (
    <div className="space-y-6">
      {actions.length > 0 ? (
        <Alert tone="error">
          <strong>Action required:</strong> {actions.map((a) => a.title).join(", ")}. {actions[0]?.client_remarks}
        </Alert>
      ) : null}
      {negative ? (
        <Alert tone="error">
          This application is marked <strong>{APP_STATUS[app.status].label}</strong>.{app.status_note ? ` ${app.status_note}` : ""}
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <ProgressRing percent={progress.percent} size={220} label="Application completed" />
          <p className="mt-4 max-w-xs text-sm text-slate-600">
            Your application is progressing. Please check your timeline for the latest updates.
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {progress.completed} of {progress.applicable} applicable stages completed
          </p>
          {current ? (
            <p className="mt-4 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-600">
              Current stage: {current.title} ({STAGE_STATUS[current.status].label})
            </p>
          ) : null}
        </Card>
        <Card>
          <CardHeader><CardTitle>Application information</CardTitle></CardHeader>
          <CardContent>
            <DetailList
              items={[
                { label: "Application Category", value: CATEGORY[app.category].short },
                { label: "Subcategory", value: app.subcategories?.name },
                { label: "Destination Country", value: app.countries?.name },
                { label: app.category === "study" ? "University / Institution" : app.category === "immigration" ? "Employer / Institution" : "Host / Institution", value: app.institution },
                { label: app.category === "study" ? "Program" : app.category === "immigration" ? "Job Position" : "Purpose", value: app.program },
                { label: app.category === "visit" ? "Travel Date" : "Intake / Start Date", value: formatDate(app.intake_date) },
                { label: "Application Manager", value: names.get(app.manager_id ?? "") ?? "To be assigned" },
                { label: "Counsellor", value: names.get(app.counsellor_id ?? "") ?? "To be assigned" },
                { label: "Current Status", value: APP_STATUS[app.status].label },
                { label: "Opened on", value: formatDate(app.created_at) },
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Progress breakdown</CardTitle>
          <p className="text-sm text-slate-500">
            Progress is calculated automatically from completed stages. Stages marked Not Applicable are excluded.
          </p>
        </CardHeader>
        <ProgressBreakdown stages={stages} />
      </Card>
    </div>
  );
}
