import { expect, it } from "vitest";
import { GET } from "@/app/api/usage/route";
import type { Usage } from "@/lib/usage";

function get(query = "") {
  return GET(new Request("http://localhost/api/usage?" + query));
}

it.each([
  "startDate=2026-02-29",
  "endDate=tomorrow",
  "service=unknown",
  "service=search&service=ledger",
  "startDate=2026-10-20&endDate=2026-10-19",
])("returns a meaningful 400 for %s", async (query) => {
  const result = get(query);
  expect(result.status).toBe(400);
  expect((await result.json()).error).toBeTruthy();
});

it("combines both inclusive boundaries with normalized service and search", async () => {
  const result: Usage = await get(
    "service=SeARch&q=ARCH&startDate=2026-10-17&endDate=2026-10-23",
  ).json();
  expect(result.daily).toHaveLength(7);
  expect(result.breakdown.map((r) => r.service)).toEqual(["search"]);
  expect(result.summary).toMatchObject({ requests: 1605568, errors: 13495 });
  expect(result.insights).toEqual([]);
  expect(result.comparison?.days).toBe(7);
  expect(result.datasetQuality.raw).toBe(241);
});

it.each([
  "q=not-found",
  "startDate=2027-01-01&endDate=2027-01-08",
  "startDate=2027-01-01",
  "endDate=2025-01-01",
])("returns empty results for %s", async (query) => {
  expect(await get(query).json()).toMatchObject({
    daily: [],
    breakdown: [],
    insights: [],
    summary: { requests: null },
  });
});

it("attributes partial days and peak latency to the right services", async () => {
  const { daily }: Usage = await get().json();
  expect(daily[18].missingServices).toEqual(["web-gateway"]);
  expect(daily[8].missingCosts).toEqual(["search"]);
  expect(daily[4].missingLatency).toEqual(["media-resize"]);
  expect(daily[29].highestP95Services).toEqual(["search"]);
});

it("retains the October 19 gap when filtered and never compares incomplete KPI windows", async () => {
  const result: Usage = await get(
    "service=web-gateway&startDate=2026-10-17",
  ).json();
  expect(result.daily[2]).toMatchObject({
    date: "2026-10-19",
    requests: null,
    highestP95Services: [],
  });
  expect(result.breakdown[0].reliability?.previous.days).toBe(6);
  expect(result.comparison).toBeNull();
  const recent: Usage = await get("startDate=2026-10-24").json();
  expect(recent.incompleteBaseline).toBe(true);
  expect(recent.comparison).toBeNull();
});

it("withholds only spending changes when the previous period includes an unverified cost", async () => {
  const result: Usage = await get(
    "service=search&startDate=2026-10-10&endDate=2026-10-10",
  ).json();
  expect(result.comparison?.cost).toBeNull();
  expect(result.comparison?.requests).toBeTypeOf("number");
  expect(result.comparison?.errorRate).toBeTypeOf("number");
});

it("does not replace missing cost or p95 with zero", async () => {
  expect(
    (await get("service=search&startDate=2026-10-09&endDate=2026-10-09").json())
      .summary,
  ).toMatchObject({ cost: null, requests: 273809, highestP95: 248 });
  expect(
    (await get("service=auth-api&endDate=2026-10-15").json()).breakdown[0]
      .latestP95,
  ).toBeNull();
});

it("reconciles the original snapshot and identifies the strongest signal", async () => {
  const result: Usage = await get().json();
  expect(result.datasetQuality).toMatchObject({ raw: 241, accepted: 239 });
  expect(result.services).toHaveLength(8);
  const issues = result.datasetQuality.issues;
  expect(issues.duplicates).toHaveLength(1);
  expect(issues.conflicts).toHaveLength(1);
  expect(issues.missingLatency).toHaveLength(2);
  expect(issues.excludedCosts).toHaveLength(1);
  expect(issues.missingDays).toEqual(["web-gateway · 2026-10-19"]);
  expect(result.summary).toMatchObject({
    requests: 44229319,
    errors: 167518,
    cost: 16713.25,
  });
  expect(result.summary.errorRate).toBeCloseTo(0.378748766, 9);
  expect(result.comparison).toBeNull();
  expect(result.insights[0]).toMatchObject({
    service: "search",
    latestP95: 1389,
    previous: {
      requests: 1605568,
      errors: 13495,
      startDate: "2026-10-17",
      endDate: "2026-10-23",
      medianDailyP95: 264,
    },
    latest: {
      requests: 1564182,
      errors: 42156,
      startDate: "2026-10-24",
      endDate: "2026-10-30",
      medianDailyP95: 1102,
    },
  });
  expect(result.insights[0].change).toBeCloseTo(1.85, 2);
});
