import { expect, it } from "vitest";
import { reliability } from "@/lib/insights";
import { calendar } from "@/lib/dates";
import { cleanData } from "@/lib/clean-data";
import { usage } from "@/lib/usage";

const start = "2025-05-21",
  end = "2025-06-03";
const rows = calendar(start, end).map((date, i) => ({
  date,
  service: "inventory",
  region: "us",
  requests: 2000,
  errors: i < 7 ? 10 : 40,
  p95: i < 7 ? 50 : 100,
  costCents: 30,
}));

it("detects deterioration across two calendar weeks", () => {
  expect(reliability(rows, start, end)).toMatchObject({
    trend: "Worsening",
    change: 1.5,
    latencyChange: 50,
  });
});

it.each([
  [20, 22, "Worsening"],
  [22, 20, "Improving"],
  [20, 21, "Stable"],
])(
  "classifies %i to %i daily errors at the 0.10 pp boundary",
  (before, after, trend) => {
    const sample = rows.map((row, i) => ({
      ...row,
      errors: i < 7 ? before : after,
    }));
    expect(reliability(sample, start, end)?.trend).toBe(trend);
  },
);

it("requires enough history, volume and observations per week", () => {
  expect(reliability(rows.slice(1), rows[1].date, end)).toBeNull();
  expect(reliability(rows.slice(2), start, end)).toBeNull();
  expect(
    reliability(
      rows.map((row) => ({ ...row, requests: 500 })),
      start,
      end,
    ),
  ).toBeNull();
});

it("can still compare errors when p95 coverage is poor", () => {
  expect(
    reliability(
      rows.map((row) => ({ ...row, p95: null })),
      start,
      end,
    ),
  ).toMatchObject({ trend: "Worsening", latencyChange: null });
});

it("ranks by deterioration, not by the highest absolute error rate", () => {
  const readings = [
    ...rows,
    ...rows.map((row, i) => ({
      ...row,
      service: "delivery",
      errors: i < 7 ? 80 : 90,
    })),
    ...rows.map((row, i) => ({
      ...row,
      service: "catalog",
      errors: i < 7 ? 15 : 14,
    })),
  ];
  const data = cleanData(readings, ["catalog", "delivery", "inventory"]);
  const result = usage(data, { startDate: start, endDate: end, q: "" });
  expect(result.insights.map((item) => item.service)).toEqual([
    "inventory",
    "delivery",
  ]);
  expect(result.insights[0].latest.errorRate).toBeLessThan(
    result.insights[1].latest.errorRate,
  );
});
