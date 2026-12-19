import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bell,
  BookOpen,
  CreditCard,
  FileText,
  Globe,
  ImageIcon,
  KeyRound,
  Minus,
  Search,
  Server,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { Service } from "@/lib/usage";
import { number, percent, signed, usd } from "@/lib/format";

const icons: Record<string, typeof Server> = {
  search: Search,
  "auth-api": KeyRound,
  "payments-api": CreditCard,
  notifications: Bell,
  reports: FileText,
  "web-gateway": Globe,
  ledger: BookOpen,
  "media-resize": ImageIcon,
};
const columns = [
  ["service", "Service"],
  ["region", "Region"],
  ["requests", "Requests"],
  ["errorRate", "Error rate"],
  ["latestP95", "Latest p95"],
  ["cost", "Cost"],
  ["reliability", "Reliability trend"],
] as const;
type Column = (typeof columns)[number][0];

function Trend({ value }: { value: Service["reliability"] }) {
  if (!value) return <span className="text-muted">Insufficient data</span>;
  const status = {
    Worsening: [TrendingUp, "bg-rose-50 text-rose-700"],
    Improving: [TrendingDown, "bg-emerald-50 text-emerald-800"],
    Stable: [Minus, "bg-slate-100 text-slate-600"],
  } as const;
  const [Icon, style] = status[value.trend];
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium " +
          style
        }
      >
        <Icon size={14} />
        {value.trend}
      </span>
      <span
        className="text-xs text-muted"
        title={`${percent(value.previous.errorRate)} → ${percent(value.latest.errorRate)}`}
      >
        {signed(value.change, " pp")}
      </span>
    </div>
  );
}

export function ServiceTable({
  rows,
  investigate,
}: {
  rows: Service[];
  investigate: (service: string) => void;
}) {
  const [column, setColumn] = useState<Column>("reliability");
  const [descending, setDescending] = useState(true);
  function sort(field: Column) {
    setColumn(field);
    setDescending(
      field === column
        ? !descending
        : field !== "service" && field !== "region",
    );
  }
  function get(row: Service) {
    return column === "reliability" ? row.reliability?.change : row[column];
  }
  const sorted = [...rows].sort((a, b) => {
    const x = get(a),
      y = get(b);
    if (x == null || y == null) return Number(x == null) - Number(y == null);
    return (
      (descending ? -1 : 1) *
      (typeof x === "number" ? x - Number(y) : x.localeCompare(String(y)))
    );
  });
  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-[22px] py-5">
        <h2 className="flex items-center gap-2.5">
          Service breakdown{" "}
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {rows.length}
          </span>
        </h2>
        <span className="text-xs text-muted">
          Weekly error rate change in percentage points (pp)
        </span>
      </div>
      <div
        className="overflow-x-auto"
        role="region"
        aria-label="Service metrics"
        tabIndex={0}
      >
        <table className="w-full text-right text-[13px] whitespace-nowrap">
          <caption className="sr-only">
            Usage by service. Select a service to filter the dashboard.
          </caption>
          <thead>
            <tr>
              {columns.map(([field, label]) => {
                const active = field === column;
                const Icon = active
                  ? descending
                    ? ArrowDown
                    : ArrowUp
                  : ArrowUpDown;
                return (
                  <th
                    key={field}
                    scope="col"
                    aria-sort={
                      active
                        ? descending
                          ? "descending"
                          : "ascending"
                        : "none"
                    }
                  >
                    <button
                      onClick={() => sort(field)}
                      className="inline-flex items-center gap-1 hover:text-brand"
                    >
                      {label}
                      <Icon
                        size={13}
                        className={active ? "text-brand" : "text-slate-400"}
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const Icon = icons[row.service] ?? Server;
              return (
                <tr
                  key={row.service}
                  onClick={() => investigate(row.service)}
                  className="cursor-pointer hover:bg-indigo-50/50"
                >
                  <td>
                    <button className="flex items-center gap-2.5 font-medium hover:text-brand">
                      <Icon className="text-slate-500" size={16} />
                      {row.service}
                    </button>
                  </td>
                  <td className="text-muted">{row.region}</td>
                  <td>{row.requests === null ? "—" : number(row.requests)}</td>
                  <td>
                    {row.errorRate === null ? "—" : percent(row.errorRate)}
                  </td>
                  <td>
                    {row.latestP95 === null ? (
                      <span className="text-muted">Missing</span>
                    ) : (
                      number(row.latestP95) + " ms"
                    )}
                  </td>
                  <td>
                    {row.cost === null ? "—" : usd(row.cost)}
                    {row.excludedCosts > 0 && row.cost !== null && (
                      <span
                        className="text-amber-800"
                        title="Excludes unverified cost"
                      >
                        {" "}
                        *
                      </span>
                    )}
                  </td>
                  <td>
                    <Trend value={row.reliability} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.some((r) => r.excludedCosts && r.cost !== null) && (
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          * Excludes unverified spending.
        </p>
      )}
    </section>
  );
}
