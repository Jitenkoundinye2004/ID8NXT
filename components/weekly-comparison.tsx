import { dateLabel, number, percent } from "@/lib/format";
import type { Service } from "@/lib/usage";

type Comparison = NonNullable<Service["reliability"]>;

function period(week: Comparison["latest"]) {
  if (week.startDate.slice(0, 7) === week.endDate.slice(0, 7))
    return dateLabel(week.startDate) + "–" + Number(week.endDate.slice(-2));
  return `${dateLabel(week.startDate)} – ${dateLabel(week.endDate)}`;
}

function latency(ms: number | null) {
  return ms === null ? "Unavailable" : number(ms) + " ms";
}

export function WeeklyComparison({ value }: { value: Comparison }) {
  const { previous, latest } = value;
  const measures = [
    ["Error rate", percent(previous.errorRate), percent(latest.errorRate)],
    ["Errors", number(previous.errors), number(latest.errors)],
    ["Requests", number(previous.requests), number(latest.requests)],
    [
      "Median daily p95",
      latency(previous.medianDailyP95),
      latency(latest.medianDailyP95),
    ],
  ];

  return (
    <div className="mt-4 border-t border-current/15 pt-3">
      <dl className="grid gap-2 text-xs min-[400px]:text-[13px] sm:grid-cols-[1.35fr_repeat(4,1fr)]">
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-1">
          <dt className="text-xs opacity-85">Week</dt>
          <dd className="text-right sm:text-left">{period(previous)}</dd>
          <dd className="text-right font-semibold sm:text-left">
            {period(latest)}
          </dd>
        </div>
        {measures.map(([label, before, now]) => (
          <div
            className="grid grid-cols-3 gap-1 sm:grid-cols-1 sm:text-right"
            key={label}
          >
            <dt className="text-xs opacity-85">{label}</dt>
            <dd className="text-right">
              <span className="sr-only">{period(previous)} </span>
              {before}
            </dd>
            <dd className="text-right font-semibold">
              <span className="sr-only">{period(latest)} </span>
              {now}
            </dd>
          </div>
        ))}
      </dl>
      {(previous.days < 7 || latest.days < 7) && (
        <p className="mt-2 text-xs">
          Reporting days · {previous.days} of 7 in the previous week and{" "}
          {latest.days} of 7 in the latest week.
        </p>
      )}
    </div>
  );
}
