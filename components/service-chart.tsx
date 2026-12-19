import { useState } from "react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compact, dateLabel, number, percent, usd } from "@/lib/format";
import type { Usage } from "@/lib/usage";

const metrics = [
  {
    key: "requests",
    label: "Requests",
    format: number,
    tick: (v: number) => compact(v, 2),
  },
  {
    key: "errorRate",
    label: "Error rate",
    format: percent,
    tick: (v: number) => +v.toFixed(3) + "%",
  },
  {
    key: "highestP95",
    label: "P95 latency",
    format: (v: number) => number(v) + " ms",
    tick: (v: number) => compact(v, 1) + " ms",
  },
  {
    key: "cost",
    label: "Cost",
    format: usd,
    tick: (v: number) => "$" + compact(v, 2),
  },
] as const;

export function ServiceChart({
  data: { daily, breakdown, summary },
}: {
  data: Usage;
}) {
  const [active, setActive] = useState(0);
  const { key, label, format, tick } = metrics[active];
  const multiple = breakdown.length > 1;
  const description =
    key === "highestP95" && multiple ? "Highest daily service p95" : label;
  const hasData = daily.some((row) => row[key] !== null);
  const missing = summary.expected - summary.observations;
  const gaps = daily.filter((row) => row[key] === null).length;
  const intervals = Math.max(1, Math.min(10, daily.length - 1));
  const ticks =
    daily.length === 1
      ? [daily[0].date]
      : Array.from(
          { length: intervals + 1 },
          (_, i) =>
            daily[Math.round((i * (daily.length - 1)) / intervals)].date,
        );

  return (
    <section className="panel px-4 pt-5 pb-4 sm:px-[22px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2>Daily trends</h2>
        <div
          role="group"
          aria-label="Chart metric"
          className="flex max-w-full rounded-[9px] bg-[#f1f3f7] p-1"
        >
          {metrics.map((m, i) => (
            <button
              key={m.key}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className="rounded-md border border-transparent px-2 py-1.5 text-xs font-medium whitespace-nowrap text-muted hover:text-brand aria-pressed:border-line aria-pressed:bg-white aria-pressed:text-brand aria-pressed:shadow-xs sm:px-4 sm:text-[13px]"
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      {key === "highestP95" && (
        <p className="mb-3 text-sm font-medium text-muted">
          {multiple ? "Highest daily service p95" : "Recorded daily p95"} ·
          milliseconds
        </p>
      )}
      <div className="h-[222px] min-w-0 sm:h-[238px]" aria-label={description}>
        {!hasData ? (
          <div className="grid h-full place-items-center text-muted">
            No recorded {label.toLowerCase()} for this range.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={daily}
              margin={{ top: 10, right: 16, bottom: 0, left: 0 }}
            >
              <defs>
                <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#635bff" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#635bff" stopOpacity={0.015} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#e4e7ef"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tickMargin={12}
                height={34}
                ticks={ticks}
                tickFormatter={(date) => dateLabel(date)}
                minTickGap={26}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickMargin={10}
                tickCount={5}
                width={key === "highestP95" ? 68 : 54}
                tickFormatter={tick}
                domain={["auto", "auto"]}
                allowDecimals={key !== "requests"}
              />
              <Tooltip
                filterNull={false}
                cursor={{ stroke: "#918aff", strokeDasharray: "4 4" }}
                content={({ label: date, active }) => {
                  const row = daily.find((r) => r.date === date);
                  if (!active || !row) return null;
                  const value = row[key];
                  return (
                    <div className="panel p-3 text-xs shadow-md!">
                      <p className="mb-1 font-medium">
                        {dateLabel(row.date, true)}
                      </p>
                      <p>
                        {description}{" "}
                        <strong className="ml-1 text-brand">
                          {value === null ? "No data" : format(value)}
                        </strong>
                      </p>
                      {key === "errorRate" && row.errors !== null && (
                        <p>{number(row.errors)} errors</p>
                      )}
                      {row.observations < breakdown.length && (
                        <p>
                          {row.observations} of {breakdown.length} services
                          reported
                        </p>
                      )}
                      {key === "cost" && row.excludedCosts > 0 && (
                        <p>Partial cost data</p>
                      )}
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey={key}
                stroke="#5549ed"
                strokeWidth={2.7}
                fill="url(#area)"
                isAnimationActive={false}
                dot={
                  daily.length < 3 || gaps > 0
                    ? { r: 3, fill: "#5549ed", stroke: "white" }
                    : false
                }
                activeDot={{ r: 5, strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      {(missing > 0 || (gaps > 0 && hasData)) && (
        <p className="mt-2 text-xs text-muted">
          {missing > 0 &&
            `Partial coverage · ${summary.observations} of ${summary.expected} service-days reported. `}
          {gaps > 0 && hasData && "Gaps indicate unavailable measurements."}
        </p>
      )}
    </section>
  );
}
