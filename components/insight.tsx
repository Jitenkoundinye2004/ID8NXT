import { ArrowRight, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { number, percent } from "@/lib/format";
import type { Usage } from "@/lib/usage";

export function Insight({
  data,
  investigate,
}: {
  data: Usage;
  investigate: (service: string) => void;
}) {
  const issue = data.insights[0];
  if (!issue) {
    const eligible = data.breakdown.filter((row) => row.reliability).length;
    return (
      <section
        role="status"
        className="panel flex items-center gap-3 p-5 text-slate-700"
      >
        {eligible ? (
          <>
            <CircleCheck size={20} className="shrink-0 text-emerald-700" />
            No material rise in error rate across {eligible} of{" "}
            {data.breakdown.length} services with enough data to compare.
          </>
        ) : (
          <>
            <Info size={20} className="shrink-0 text-brand" />
            Insufficient history for a weekly trend. Select at least 14 days
            with enough traffic in both weeks.
          </>
        )}
      </section>
    );
  }
  const { service, previous, latest, latestP95 } = issue;
  const selected = data.filters.service === service;
  return (
    <section
      role="status"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#f4d3a2] bg-[#ffF8ec] px-5 py-[17px] lg:px-[22px]"
    >
      <div className="flex min-w-[min(100%,460px)] flex-1 gap-3.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#ffedcc] text-[#b5530b]">
          <TriangleAlert size={20} />
        </span>
        <div>
          <h2 className="text-base! text-[#733506]">
            {service[0].toUpperCase() + service.slice(1)} needs attention
          </h2>
          <p className="mt-1 text-[14px] leading-[1.55] text-[#75461e]">
            Error rate rose from <strong>{percent(previous.errorRate)}</strong>{" "}
            to <strong>{percent(latest.errorRate)}</strong> over the last 7
            days.
            {latestP95 !== null && (
              <>
                {" "}
                Latest p95 latency reached{" "}
                <strong>{number(latestP95)} ms</strong>.
              </>
            )}
          </p>
          {selected &&
            previous.medianDailyP95 !== null &&
            latest.medianDailyP95 !== null && (
              <p className="mt-1 text-[#75461e]">
                Median daily p95 moved from {number(previous.medianDailyP95)} ms
                to {number(latest.medianDailyP95)} ms over the same two weeks.
              </p>
            )}
        </div>
      </div>
      {!selected && (
        <button
          className="control border-[#eac696]! text-[#864905]! hover:bg-amber-50!"
          onClick={() => investigate(service)}
        >
          Investigate service <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
}
