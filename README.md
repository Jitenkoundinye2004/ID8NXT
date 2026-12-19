# Service Pulse

A morning operations dashboard for eight services. Start with the biggest change in reliability, open the affected service, then check whether traffic, errors, latency and spend moved together. The snapshot covers October 1–30, 2026.

**Search needs attention.** Its weighted error rate rose from 0.84% to 2.70% while traffic fell slightly. Daily p95 reached 1,389 ms on October 30.

## Run locally

Use Node.js 22.12+ (tested on Node 24) and npm. From the repository root, run

```sh
npm run start:local
```

Open [localhost:3000](http://localhost:3000). The launcher runs `npm ci` when Next.js is absent, then starts the development server. The first install needs registry access. Data and fonts are local. Alternatively, run `npm install` followed by `npm run dev`.

![Service Pulse overview with the Search warning, request trend and service breakdown](docs/dashboard.png)

## How it works

Next.js App Router keeps the React dashboard and HTTP API in one strict TypeScript project. The route imports the [original JSON](data/service-usage.json) from the [assignment dataset](https://hiring.id8devhub.com/datasets/service-usage.json). Zod checks dates, identifiers and counters. Pure functions in `lib/` clean the snapshot once per server module instance, then filter, aggregate and compare on each request.

The client reads filters from the URL, cancels stale requests and renders the API response with Tailwind CSS, Lucide and Recharts. Only display choices such as chart metric and table sort live in the components. No database or background job is needed for 241 rows.

## Data quality

**239 of 241 rows accepted** across 240 expected service-days. The full range contains **44,229,319 requests**, **167,518 errors** (0.378748766%, displayed as 0.38%) and **$16,713.25** in verified spend.

| Issue | Example | Decision | Impact |
| --- | --- | --- | --- |
| Duplicate | payments-api, Oct 12 | Keep one identical row | Avoid counting traffic, errors and cost twice |
| Naming conflict | payments-api and Payments-API, Oct 19 | Keep the consistently spelled canonical row and quarantine the other | Exclude the conflicting row from every metric |
| Missing latency | media-resize, Oct 5 and auth-api, Oct 15 | Leave p95 null | Keep requests, errors and cost |
| Negative cost | search, Oct 9, −$130.28 | Exclude the unverified value without assuming a refund | Spend is partial. All other measurements count |
| Missing observation | web-gateway, Oct 19 | Leave the service-day absent | Totals cover reported observations. No zero traffic is inferred |

The October 19 choice is an assumption. After trimming and lowercasing, both rows share one service and date. The mixed-case row resembles web-gateway traffic, but there is no source identifier proving that attribution. If there is no unique canonical winner, the entire conflict is quarantined.

Invalid dates, unknown services, empty regions, negative or non-integer counts and errors above requests reject a row. Missing, negative or non-finite latency and cost affect only that measurement. Coverage uses the expected inventory and calendar dates between the first and last accepted observations.

## Metrics and prioritization

- **Requests** sum observed counters. **Error rate** is `100 × total errors / total requests`. A zero denominator produces an unavailable rate. **Cost** sums integer cents. No valid readings yields a missing value.
- **KPI changes** compare the preceding equally long calendar range, requiring full service-day coverage on both sides. Cost also requires valid spending throughout. Traffic and cost use relative percentages with a nonzero baseline. Error rate uses percentage points. Traffic changes are neutral.
- **Latency** shows the daily recorded p95 for one service or the highest reported service p95 per day across services. A pooled percentile requires the underlying distribution. The table marks a missing final-day reading explicitly.
- **Reliability** compares the last seven calendar days in the selection with the preceding seven. Each week needs at least six observations and 10,000 requests per service. An increase of at least 0.10 percentage points is *Worsening*, a decrease of that size is *Improving*, and smaller moves are *Stable*. Short or sparse windows show *Insufficient data*. Median daily p95 is compared separately with at least five readings in each week.

The dashboard ranks qualifying services by unrounded error-rate change. Equal-length weeks balance weekdays and weekends. The volume and coverage floors reduce noisy alerts. These are triage rules, not service-level objectives.

| Search | Requests | Errors | Weighted rate | Median daily p95 |
| --- | ---: | ---: | ---: | ---: |
| Oct 17–23 | 1,605,568 | 13,495 | 0.84% | 264 ms |
| Oct 24–30 | 1,564,182 | 42,156 | 2.70% | 1,102 ms |

The increase is **1.85 percentage points** using unrounded rates. The data supports investigation but cannot establish a cause.

## API

```http
GET /api/usage
GET /api/usage?service=search&startDate=2026-10-15&endDate=2026-10-30
GET /api/usage?q=api
```

All parameters are optional. `service` matches one normalized identifier. `q` is a case-insensitive substring of the service name and combines with the other filters. `startDate` and `endDate` are inclusive ISO calendar dates (`YYYY-MM-DD`), defaulting to the snapshot boundaries. Presets end at the latest dataset date. Dates use UTC throughout.

The [response type](lib/usage.ts) includes `metadata`, `services`, `filters`, `summary`, `comparison`, `daily`, `breakdown`, `insights` and global `datasetQuality`. The latter lists affected observations and explanations regardless of filters. A valid empty selection returns HTTP 200 with empty arrays and null metrics. Invalid dates, inverted ranges and unknown services return HTTP 400 with an `error` message.

## Verification

```sh
npm run test
npm run lint
npm run build
```

Vitest covers synthetic cleaning, aggregation and insufficient-history cases, plus route validation and a full snapshot regression. Run `npm start` after building to serve the production version.

## Trade-offs and one improvement

This is a fixed snapshot with one observation per service per day. The small in-memory scans favor readability. Multiple regions per service-day would require a different identity key. Without more history, a shared alert threshold can miss a significant change in a normally very reliable service.

I would calibrate service-specific thresholds against several months of weekday-matched history, traffic levels, known incidents and reliability targets. Reviewing which alerts preceded actual incidents would help tune sensitivity.

## Use of Codex

Codex implemented the application, wrote tests and documentation, and ran the checks. A separate script inspected the raw JSON and recomputed totals and weekly Search figures independently of the application code. Local HTTP requests and headless Chrome checks covered filtering, sorting, chart switching, history navigation, responsive layouts and recovery from an intentionally failed API request.
