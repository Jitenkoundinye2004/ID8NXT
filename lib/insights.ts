import { aggregate } from "./aggregate";
import type { Reading } from "./clean-data";
import { dayCount, shift } from "./dates";

// Median of daily p95 readings describes a typical day, never a pooled percentile.
function week(rows: Reading[]) {
  const { requests, errors, errorRate } = aggregate(rows);
  const latencies = rows
    .flatMap((row) => (row.p95 === null ? [] : [row.p95]))
    .sort((a, b) => a - b);
  const middle = Math.floor(latencies.length / 2);
  const medianDailyP95 =
    latencies.length < 5
      ? null
      : (latencies[middle] +
          latencies[Math.floor((latencies.length - 1) / 2)]) /
        2;
  if (rows.length < 6 || !requests || requests < 10_000 || errorRate === null)
    return null;
  return { requests, errors, errorRate, medianDailyP95, days: rows.length };
}

export function reliability(rows: Reading[], start: string, end: string) {
  if (dayCount(start, end) < 14) return null;
  const split = shift(end, -6);
  const from = shift(end, -13);
  const previous = week(rows.filter((r) => r.date >= from && r.date < split));
  const latest = week(rows.filter((r) => r.date >= split && r.date <= end));
  if (!previous || !latest) return null;

  const change = latest.errorRate - previous.errorRate;
  const latencyChange =
    latest.medianDailyP95 === null || previous.medianDailyP95 === null
      ? null
      : latest.medianDailyP95 - previous.medianDailyP95;
  const trend =
    change >= 0.1 ? "Worsening" : change <= -0.1 ? "Improving" : "Stable";
  return { previous, latest, change, latencyChange, trend } as const;
}
