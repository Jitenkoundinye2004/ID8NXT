import { expect, it } from "vitest";
import { cleanData } from "@/lib/clean-data";

const row = {
  service: "shop",
  date: "2026-02-01",
  region: "west",
  requests: 80,
  errors: 2,
  p95_ms: 30,
  cost_usd: 1.2,
};
function clean(...rows: unknown[]) {
  return cleanData(rows, ["shop"]);
}

it("counts exact duplicates once", () => {
  const data = clean(row, { ...row });
  expect(data.rows).toHaveLength(1);
  expect(data.quality.issues.duplicates).toHaveLength(1);
});

it("prefers the canonical name regardless of input order and normalizes lone aliases", () => {
  const other = { ...row, service: " Shop ", requests: 200 };
  expect(clean(other).rows[0].service).toBe("shop");
  for (const rows of [
    [other, row],
    [row, other],
  ]) {
    const data = clean(...rows);
    expect(data.rows.map((r) => r.requests)).toEqual([80]);
    expect(data.quality.issues.conflicts).toHaveLength(1);
  }
});

it("quarantines unresolved ties", () => {
  const data = clean(
    row,
    { ...row, requests: 500 },
    { ...row, date: "2026-02-02" },
  );
  expect(data.quality.issues.conflicts).toHaveLength(2);
  expect(data.rows).toHaveLength(1);
});

it.each([null, -1, Infinity, NaN])(
  "keeps counts when a measurement is invalid (%s)",
  (value) => {
    const data = clean({ ...row, p95_ms: value, cost_usd: value });
    expect(data.rows[0]).toMatchObject({
      requests: 80,
      errors: 2,
      p95: null,
      costCents: null,
    });
    expect(data.quality.issues.excludedCosts).toHaveLength(1);
    expect(data.quality.issues.missingLatency).toHaveLength(1);
  },
);

it("rejects impossible dates and counters", () => {
  const invalid = [
    { date: "2026-02-29" },
    { errors: 81 },
    { requests: -1 },
    { errors: -1 },
    { requests: Infinity },
    { errors: 1.2 },
  ];
  const data = clean(row, ...invalid.map((change) => ({ ...row, ...change })));
  expect(data.quality.issues.rejected).toHaveLength(invalid.length);
});

it("finds missing days across a month boundary", () => {
  const data = clean(row, { ...row, date: "2026-01-30" });
  expect(data.quality.issues.missingDays).toEqual(["shop · 2026-01-31"]);
});
