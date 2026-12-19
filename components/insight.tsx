import { ArrowRight, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { number, percent, signed } from "@/lib/format";
import type { Usage } from "@/lib/usage";
import { WeeklyComparison } from "./weekly-comparison";
import { dayCount, shift } from "@/lib/dates";

export function Insight({
  data,
  investigate,
  expandRange,
}: {
  data: Usage;
  investigate: (service: string) => void;
  expandRange: (startDate: string) => void;
}) {
  const issue = data.insights[0];
  const single = data.breakdown.length === 1 ? data.breakdown[0] : null;
  const comparison = single?.reliability;
  const eligible = data.breakdown.filter((row) => row.reliability).length;
  if (!eligible) {
    const { startDate, endDate } = data.filters;
    const canExpand =
      dayCount(startDate, endDate) < 14 &&
      dayCount(data.metadata.startDate, endDate) >= 14 &&
      endDate <= data.metadata.endDate;
    return (
      <section
        role="status"
        className="panel flex flex-wrap items-center justify-between gap-3 p-5 text-slate-700"
      >
        <p className="flex items-center gap-3">
          <Info size={20} className="shrink-0 text-brand" />
          Weekly trends need 14 calendar days with at least 6 reporting days and
          10,000 requests per week.
        </p>
        {canExpand && (
          <button
            className="control text-brand"
            onClick={() => expandRange(shift(endDate, -13))}
          >
            Compare 14 days <ArrowRight size={16} />
          </button>
        )}
      </section>
    );
  }

  const service = issue?.service ?? single?.service;
  const name = service && service[0].toUpperCase() + service.slice(1);
  const Icon = issue ? TriangleAlert : CircleCheck;
  const detail = comparison ?? issue;
  const latestP95 = issue?.latestP95 ?? single?.latestP95;
  return (
    <section
      aria-label="Reliability summary"
      className={
        issue
          ? "rounded-xl border border-[#f4d3a2] bg-[#fff8ec] px-5 py-[17px] text-[#75461e] lg:px-[22px]"
          : "panel px-5 py-[17px] text-slate-700"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-[min(100%,450px)] flex-1 items-start gap-3">
          <span
            className={
              "grid size-9 shrink-0 place-items-center rounded-full " +
              (issue
                ? "bg-[#ffedcc] text-[#b5530b]"
                : "bg-emerald-50 text-emerald-700")
            }
          >
            <Icon size={20} />
          </span>
          <div role="status">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base!">
                {issue
                  ? name + " needs attention"
                  : comparison
                    ? name + " · " + comparison.trend
                    : "No material rise in error rate"}
              </h2>
              {detail && (
                <span
                  className={
                    "rounded-md px-2 py-0.5 text-xs font-semibold " +
                    (issue ? "bg-[#ffe5df] text-[#a63221]" : "bg-slate-100")
                  }
                >
                  {signed(detail.change, " pp")}
                </span>
              )}
            </div>
            <p className="mt-1 leading-[1.55]">
              {detail ? (
                <>
                  {percent(detail.previous.errorRate) ===
                  percent(detail.latest.errorRate) ? (
                    <>
                      Error rate held near{" "}
                      <strong>{percent(detail.latest.errorRate)}</strong> across
                      both weeks.
                    </>
                  ) : (
                    <>
                      Error rate {detail.change > 0 ? "rose" : "fell"} from{" "}
                      <strong>{percent(detail.previous.errorRate)}</strong> to{" "}
                      <strong>{percent(detail.latest.errorRate)}</strong> over
                      the last 7 days.
                    </>
                  )}
                  {latestP95 != null && (
                    <>
                      {" "}
                      Latest p95 latency reached{" "}
                      <strong>{number(latestP95)} ms</strong>.
                    </>
                  )}
                </>
              ) : (
                <>
                  Compared the last two weeks for {eligible} of{" "}
                  {data.breakdown.length} services.
                </>
              )}
            </p>
          </div>
        </div>
        {issue && data.filters.service !== issue.service && (
          <button
            className="control border-[#eac696]! text-[#864905]! hover:bg-amber-50!"
            onClick={() => investigate(issue.service)}
          >
            Investigate service <ArrowRight size={16} />
          </button>
        )}
      </div>
      {comparison && <WeeklyComparison value={comparison} />}
    </section>
  );
}
