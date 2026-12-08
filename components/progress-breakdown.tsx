import { STAGE_STATUS } from "@/lib/labels";
import { stageShare } from "@/lib/progress";
import type { Stage } from "@/lib/types";
import { StatusBadge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export function ProgressBreakdown({ stages }: { stages: Stage[] }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>#</TH>
          <TH>Stage</TH>
          <TH>Status</TH>
          <TH className="text-right">Share of progress</TH>
          <TH className="text-right">Counted</TH>
        </tr>
      </THead>
      <TBody>
        {stages.map((s) => {
          const share = stageShare(s, stages);
          return (
            <TR key={s.id} className={s.status === "not_applicable" ? "opacity-50" : ""}>
              <TD className="text-slate-400">{s.position}</TD>
              <TD className="font-medium text-navy">{s.title}</TD>
              <TD><StatusBadge value={s.status} map={STAGE_STATUS} /></TD>
              <TD className="text-right tabular-nums">{s.status === "not_applicable" ? "Excluded" : `${share.toFixed(1)}%`}</TD>
              <TD className="text-right tabular-nums font-semibold">{s.status === "completed" ? <span className="text-success">+{share.toFixed(1)}%</span> : "0%"}</TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
