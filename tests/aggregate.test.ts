import { expect, it } from "vitest";
import { aggregate, changes } from "@/lib/aggregate";
import { cleanData } from "@/lib/clean-data";
import { usage } from "@/lib/usage";

const row = {
  service: "store",
  region: "eu",
  date: "2026-01-01",
  requests: 10,
  errors: 1,
  costCents: 10,
  p95: 42,
};

it("weights errors by traffic and adds integer cents", () => {
  expect(
    aggregate([row, { ...row, requests: 90, costCents: 20 }]),
  ).toMatchObject({ errorRate: 2, cost: 0.3 });
});

it("distinguishes zero traffic from no observations", () => {
  expect(aggregate([{ ...row, requests: 0, errors: 0 }])).toMatchObject({
    requests: 0,
    errorRate: null,
  });
  expect(aggregate([])).toMatchObject({
    requests: null,
    errorRate: null,
    cost: null,
  });
});

it("uses percentage points for errors and relative changes for spend and requests", () => {
  const current = aggregate([{ ...row, requests: 20, costCents: 5 }]);
  expect(changes(current, aggregate([row]))).toEqual({
    requests: 100,
    cost: -50,
    errorRate: -5,
  });
});

it("leaves gaps in the calendar and withholds comparisons when coverage is partial", () => {
  const data = cleanData([row, { ...row, date: "2026-01-03" }], ["store"]);
  const result = usage(data, {
    startDate: "2026-01-02",
    endDate: "2026-01-03",
    q: "",
  });
  expect(result.daily.map((day) => day.requests)).toEqual([null, 10]);
  expect(result.comparison).toBeNull();
});
