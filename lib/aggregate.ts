import type { Reading } from "./clean-data";

export function aggregate(rows: Reading[]) {
  let requests = 0,
    errors = 0,
    cents = 0,
    excludedCosts = 0;
  let highestP95: number | null = null;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    if (row.costCents === null) excludedCosts++;
    else cents += row.costCents;
    if (row.p95 !== null) highestP95 = Math.max(highestP95 ?? 0, row.p95);
  }
  return {
    observations: rows.length,
    requests: rows.length ? requests : null,
    errors: rows.length ? errors : null,
    errorRate: requests ? (errors / requests) * 100 : null,
    cost: rows.length > excludedCosts ? cents / 100 : null,
    excludedCosts,
    highestP95,
  };
}

type Totals = ReturnType<typeof aggregate>;

function relative(now: number | null, before: number | null) {
  return now === null || !before ? null : ((now - before) / before) * 100;
}

export function changes(now: Totals, before: Totals) {
  return {
    requests: relative(now.requests, before.requests),
    errorRate:
      now.errorRate === null || before.errorRate === null
        ? null
        : now.errorRate - before.errorRate,
    cost:
      now.excludedCosts || before.excludedCosts
        ? null
        : relative(now.cost, before.cost),
  };
}
