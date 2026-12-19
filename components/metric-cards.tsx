import { CircleAlert, DollarSign, ArrowLeftRight, Info } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { compact, number, percent, usd } from "@/lib/format";
import type { Usage } from "@/lib/usage";

const metrics = [
  {
    key: "requests",
    title: "Total requests",
    Icon: ArrowLeftRight,
    color: "#5148ef",
    tint: "#eeedff",
  },
  {
    key: "errorRate",
    title: "Error rate",
    Icon: CircleAlert,
    color: "#dc4354",
    tint: "#fff0f1",
  },
  {
    key: "cost",
    title: "Total cost",
    Icon: DollarSign,
    color: "#059879",
    tint: "#e1f8f1",
  },
] as const;

export function MetricCards({
  data: { summary, comparison, daily },
}: {
  data: Usage;
}) {
  const values = {
    requests: summary.requests === null ? "—" : compact(summary.requests),
    errorRate: summary.errorRate === null ? "—" : percent(summary.errorRate),
    cost: summary.cost === null ? "—" : usd(summary.cost),
  };
  const notes = {
    requests:
      summary.requests !== null && number(summary.requests) + " requests",
    errorRate: summary.errors !== null && number(summary.errors) + " errors",
    cost: summary.excludedCosts ? (
      <span className="flex items-center gap-1.5 text-amber-800">
        <Info size={13} />
        {summary.excludedCosts} cost{" "}
        {summary.excludedCosts === 1 ? "value" : "values"} excluded
      </span>
    ) : (
      "USD"
    ),
  };
  return (
    <section
      aria-label="Key metrics"
      className="grid gap-3 md:grid-cols-3 lg:gap-5"
    >
      {metrics.map(({ key, title, Icon, color, tint }) => {
        const delta = comparison?.[key];
        const direction =
          key === "requests" || !delta
            ? "text-muted"
            : delta > 0
              ? "text-rose-700"
              : "text-emerald-700";
        return (
          <article
            key={key}
            className="panel relative px-4 py-3.5 md:px-5 md:py-[18px] lg:px-[22px]"
          >
            <h2 className="flex items-center gap-2.5 text-sm! font-medium! tracking-normal! text-slate-700">
              <span
                className="grid size-[30px] place-items-center rounded-lg"
                style={{ background: tint, color }}
              >
                <Icon size={17} strokeWidth={2.2} />
              </span>
              {title}
            </h2>
            <p className="mt-1.5 text-[27px] leading-[1.15] font-semibold tracking-[-.045em] md:mt-3 lg:text-[32px] xl:text-[35px]">
              {values[key]}
            </p>
            <div className="mt-1.5 text-[13px] text-muted">{notes[key]}</div>
            {delta != null && (
              <p className="mt-1.5 text-xs text-muted">
                <span className={"font-medium " + direction}>
                  {delta > 0 ? "+" : ""}
                  {delta.toFixed(2)}
                  {key === "errorRate" ? " pp" : "%"}
                </span>{" "}
                vs prior {comparison?.days}{" "}
                {comparison?.days === 1 ? "day" : "days"}
              </p>
            )}
            {daily.length > 1 && (
              <div aria-hidden className="spark absolute">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart
                    data={daily}
                    margin={{ top: 4, bottom: 3, left: 1, right: 1 }}
                    accessibilityLayer={false}
                  >
                    <defs>
                      <linearGradient id={key} x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={color}
                          stopOpacity={0.19}
                        />
                        <stop offset="100%" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      dataKey={key}
                      type="monotone"
                      stroke={color}
                      strokeWidth={2}
                      fill={`url(#${key})`}
                      dot={false}
                      isAnimationActive={false}
                      baseValue="dataMin"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
