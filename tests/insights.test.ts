import { expect, it } from "vitest";
import { reliability } from "@/lib/insights";
import { calendar } from "@/lib/dates";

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
