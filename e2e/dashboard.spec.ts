import { expect, test } from "@playwright/test";

test("investigate a degradation and return to the overview", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning")
      errors.push(msg.text());
  });
  await page.goto("/");
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByText("44,229,319 requests")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Search needs attention" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Investigate service" }).click();
  await expect(page.getByLabel("Reliability summary")).toContainText("42,156");
  await expect(page.getByLabel("Reliability summary")).toContainText(
    "1,102 ms",
  );
  await expect(page).toHaveURL(/service=search/);
  await page.reload();
  await expect(page.getByRole("combobox")).toHaveValue("search");
  await page.getByRole("button", { name: "Date range" }).click();
  await page.getByRole("button", { name: "Last 7 days" }).click();
  await expect(page.getByText("1,564,182 requests")).toBeVisible();
  await expect(page.getByText(/Weekly trends need/)).toBeVisible();
  await page.goBack();
  await expect(page.getByText("6,930,654 requests")).toBeVisible();
  await page.goForward();
  await expect(page.getByText("1,564,182 requests")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  expect(errors).toEqual([]);
});

test("inspect incomplete days, sort services, search and reset", async ({
  page,
}) => {
  await page.goto("/");
  const metrics = page.getByRole("group", { name: "Chart metric" });
  await metrics.getByText("Requests").click();
  await expect(page.getByText(/web-gateway did not report/)).toBeVisible();
  await metrics.getByText("Cost").click();
  await expect(page.getByText(/search cost excluded/)).toBeVisible();
  await metrics.getByText("P95 latency").click();
  await expect(page.getByText(/media-resize p95 unavailable/)).toBeVisible();
  await page
    .getByRole("columnheader", { name: "Requests" })
    .getByRole("button")
    .click();
  await expect(page.locator("tbody tr").first()).toContainText("web-gateway");
  await page.getByRole("searchbox").pressSequentially("aPI");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await page.getByRole("searchbox").fill("no-match");
  await expect(page.getByText("No matching observations")).toBeVisible();
  await page.getByRole("status").getByText("Reset filters").click();
  await page.getByRole("button", { name: "Data quality" }).click();
  await expect(page.getByText(/Payments-API · 2026-10-19/)).toBeVisible();
});

test("mobile custom dates distinguish missing cost from zero", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/?service=search");
  await expect(page.getByText("6,930,654 requests")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("button", { name: "Date range" }).click();
  await page.getByLabel("Start date").fill("2026-10-09");
  await page.getByLabel("End date").fill("2026-10-09");
  await page.getByRole("button", { name: "Apply dates" }).click();
  await expect(page.getByText("273,809 requests")).toBeVisible();
  await page
    .getByRole("group", { name: "Chart metric" })
    .getByText("Cost")
    .click();
  await expect(page.getByText(/No recorded cost/)).toBeVisible();
});

test("retry recovers a failed API request", async ({ page }) => {
  await page.route("**/api/usage**", (route) => route.abort());
  await page.goto("/");
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible();
  await page.unroute("**/api/usage**");
  await retry.click();
  await expect(page.getByText("44,229,319 requests")).toBeVisible();
});

test("keyboard investigation expands history without moving the selected end date", async ({
  page,
}) => {
  await page.goto("/?service=search&startDate=2026-10-17&endDate=2026-10-23");
  const dates = page.getByRole("button", { name: "Date range" });
  await dates.press("Enter");
  await page.keyboard.press("Escape");
  await expect(dates).toBeFocused();
  await page.getByRole("button", { name: "Compare 14 days" }).press("Enter");
  await expect(page.getByLabel("Reliability summary")).toContainText(
    "Oct 10–16",
  );
  await expect(page.getByLabel("Reliability summary")).toContainText(
    "Oct 17–23",
  );
  await expect(page.getByRole("combobox")).toHaveValue("search");
  await expect(page).toHaveURL(/startDate=2026-10-10&endDate=2026-10-23/);
});
