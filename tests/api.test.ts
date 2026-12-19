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

it.each(["q=not-found", "startDate=2027-01-01&endDate=2027-01-08"])(
  "returns empty results for %s",
  async (query) => {
    expect(await get(query).json()).toMatchObject({
      daily: [],
      breakdown: [],
      insights: [],
      summary: { requests: null },
    });
  },
);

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
    previous: { requests: 1605568, errors: 13495 },
    latest: { requests: 1564182, errors: 42156 },
  });
  expect(result.insights[0].change).toBeCloseTo(1.85, 2);
});
