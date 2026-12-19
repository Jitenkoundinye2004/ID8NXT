# Service Pulse

Service Pulse helps an operations lead decide which of eight services to investigate first. It combines traffic, reliability, latency and spending in one dashboard for **October 1–30, 2026**.

**Start with Search.** In the final week, errors more than tripled while request volume fell by 2.6%. The weighted error rate rose from **0.84% to 2.70%**, and daily p95 latency reached **1,389 ms** on October 30.

[Quick start](#quick-start) · [Investigation](#investigating-search) · [Data quality](#data-quality) · [API](#api) · [Testing](#testing)

## Quick start

Use Node.js 22.12 or later, npm and Git. The application was tested with Node.js 24.

```sh
git clone https://github.com/Jitenkoundinye2004/ID8NXT.git
cd ID8NXT
npm run start:local
```

Open [http://localhost:3000](http://localhost:3000). The [launcher](scripts/start-local.mjs) runs `npm ci` if Next.js is missing, then starts the development server. The first install needs access to npm. The dataset and fonts are local. No API keys or database setup are required.

If you prefer separate steps, run `npm install` and `npm run dev`.

![Operations overview showing the Search alert, daily error rate and service rankings](docs/dashboard.png)

## Investigating Search

1. Choose **Investigate service** to open the [Search view](http://localhost:3000/?service=search). Compare the two weeks below, then select **P95 latency** to see when latency began rising.
2. Select **Last 7 days**. The cards compare Search with the preceding week. The reliability alert needs both weeks inside the selection, so choose **Compare 14 days** to restore it.
3. Reset the filters and select **Requests**. The October 19 total covers only seven services. Open **Data quality** to see why the apparent traffic dip deserves caution.

| Search | Requests | Errors | Weighted error rate | Median daily p95 |
| --- | ---: | ---: | ---: | ---: |
| Oct 17–23 | 1,605,568 | 13,495 | 0.84% | 264 ms |
| Oct 24–30 | 1,564,182 | 42,156 | 2.70% | 1,102 ms |

The increase is **1.85 percentage points**. The calculation subtracts the two rates before rounding. The evidence supports prioritizing Search, but these daily summaries cannot identify the cause.

<details>
<summary>View the Search investigation on desktop and mobile</summary>

![Search dashboard comparing two weeks of traffic, errors and latency](docs/search.png)

<img src="docs/mobile.png" width="320" alt="Search investigation on a mobile screen">

</details>

## How the numbers work

| Dashboard metric | Full snapshot | Calculation |
| --- | ---: | --- |
| Total requests | 44,229,319 | Sum of requests across accepted observations |
| Error rate | 0.38% | 100 × 167,518 errors ÷ 44,229,319 requests |
| Total cost | $16,713.25 | Sum of valid costs in integer cents, converted to USD for display |

**Card comparisons** use the immediately preceding period of equal length. Both periods need complete service-day coverage. Cost changes also require valid spending throughout. Traffic and cost use relative percentages, while error rate uses percentage points. A zero denominator or unavailable baseline suppresses the corresponding change.

**Reliability trends** compare the final seven calendar days in the selection with the preceding seven. Each service needs at least six reporting days and 10,000 requests per week. The dashboard ranks services by the change in weighted error rate. A rise of at least 0.10 percentage points is *Worsening*, a fall of that size is *Improving*, and smaller changes are *Stable*. Short or sparse periods show *Insufficient data*. These rules guide investigation and do not establish an SLA breach.

**Latency** shows the recorded daily p95 for one service or the highest reported service p95 each day across multiple services. Computing a fleet-wide p95 would require the underlying latency distribution. The weekly comparison uses the median of daily p95 readings and requires five valid readings per week.

## Data quality

The [original JSON](data/service-usage.json) contains 241 rows. Removing one duplicate and quarantining one conflict leaves **239 accepted rows**. Eight services over 30 days gives 240 expected observations, so one service-day is missing.

| Issue | Example | Decision | Effect on metrics |
| --- | --- | --- | --- |
| Exact duplicate | `payments-api`, Oct 12 | Keep one copy | Count the observation once |
| Conflicting names | `payments-api` and `Payments-API`, Oct 19 | Retain the canonical spelling and quarantine the other row | Exclude all metrics from the conflicting row |
| Missing latency | `media-resize`, Oct 5 and `auth-api`, Oct 15 | Keep p95 as null | Preserve requests, errors and cost |
| Negative cost | `search`, Oct 9, −$130.28 | Exclude the unverified amount without assuming a refund | Preserve traffic, errors and latency |
| Missing service-day | `web-gateway`, Oct 19 | Leave the observation absent | Traffic is unknown and the daily total is partial |

**October 19 assumption.** Trimming and lowercasing service names reveals a conflict. The consistently spelled `payments-api` row is the only canonical match. The mixed-case row resembles web-gateway traffic, but nothing in the source proves ownership. The cleaner never reassigns it. If no unique canonical match exists, it quarantines the entire conflicting group.

Invalid dates, unknown services, blank regions, negative or non-integer counters, and errors above requests invalidate the whole row. Missing, negative or non-finite latency and cost values affect only the individual measurement.

## Architecture

Next.js App Router keeps the React UI and HTTP API in one strict TypeScript project. With 241 input rows, the server can process the snapshot in memory.

| Stage | Implementation |
| --- | --- |
| Load and validate | [Dataset](lib/data.ts) imports the unchanged [public snapshot](https://hiring.id8devhub.com/datasets/service-usage.json) from disk. [Cleaning](lib/clean-data.ts) uses Zod to validate records and builds the audit once per server module instance. |
| Filter and calculate | The [route handler](app/api/usage/route.ts) validates query parameters. [Usage](lib/usage.ts) filters observations and calls the [aggregation](lib/aggregate.ts) and [reliability](lib/insights.ts) functions. |
| Render and explore | The [dashboard](components/dashboard.tsx) stores filters in the URL, cancels stale requests and displays results with Tailwind CSS, Recharts and Lucide. Chart selection and table sorting stay in the browser. |

## API

```http
GET /api/usage
GET /api/usage?service=search&startDate=2026-10-17&endDate=2026-10-30
GET /api/usage?q=api
```

[Try the two-week Search request locally](http://localhost:3000/api/usage?service=search&startDate=2026-10-17&endDate=2026-10-30)

| Optional parameter | Behavior |
| --- | --- |
| `service` | Exact service identifier after trimming and lowercasing |
| `q` | Case-insensitive substring of the service name, combined with other filters |
| `startDate` | Inclusive UTC calendar date in `YYYY-MM-DD` format, defaults to the first snapshot day |
| `endDate` | Inclusive UTC calendar date in `YYYY-MM-DD` format, defaults to the latest snapshot day |

The [response](lib/usage.ts) includes `metadata`, `services`, `filters`, `summary`, `comparison`, `incompleteBaseline`, `daily`, `breakdown` and `insights`. The `datasetQuality` audit always covers the full snapshot.

Valid queries with no matches return HTTP 200 with empty result arrays and null metrics. Invalid dates, inverted ranges, repeated filter parameters and unknown services return HTTP 400 with an `error` message.

## Testing

Run these commands after installing dependencies.

```sh
npm run test
npm run lint
npm run build
```

The [Vitest suite](tests) exercises cleaning, weighted aggregation, threshold boundaries, ranking, query validation and regression checks against the original dataset. To serve the production build locally, run `npm start`.

For the [Playwright browser tests](e2e/dashboard.spec.ts), build first, then run

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright starts a separate production server on port 3128. It checks investigation, history navigation, chart switching, sorting, keyboard controls, mobile filtering and recovery from an API failure. To use an installed copy of Chrome, set `PLAYWRIGHT_CHANNEL=chrome` in your environment and skip the Chromium download.

## Trade-offs and next improvement

The snapshot assumes one observation per service per day. A multi-region feed would need a region-aware identity key and explicit aggregation rules.

With more history, I would calibrate alert thresholds per service. Several months of weekday-matched traffic, incident records and reliability targets would help distinguish normal variability from changes worth investigating.

## Use of Codex

Codex implemented the application, wrote documentation and tests, and ran the checks. A separate script inspected the original JSON and recomputed the totals and weekly Search figures independently of the application logic. Local HTTP requests and headless Chrome tests verified the API and dashboard.
