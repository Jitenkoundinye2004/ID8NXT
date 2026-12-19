import { z } from "zod";
import { calendar } from "./dates";

const explanations = {
  duplicates: "Identical records count once.",
  conflicts:
    "Only a uniquely canonical spelling breaks a tie. Conflicting rows are excluded from all totals and never reassigned.",
  rejected: "Invalid identifiers, dates or counts exclude a whole record.",
  missingLatency:
    "Only latency was excluded. Other valid measurements still count.",
  excludedCosts:
    "Only spending was excluded. A negative amount does not establish a refund.",
  missingDays:
    "Totals include reported observations only. Missing traffic is unknown.",
};

const core = z
  .object({
    date: z.iso.date(),
    service: z.string().min(1),
    region: z.string().trim().min(1),
    requests: z.int().nonnegative(),
    errors: z.int().nonnegative(),
    p95_ms: z.unknown().optional(),
    cost_usd: z.unknown().optional(),
  })
  .refine((row) => row.errors <= row.requests, "Errors exceed requests");

type Candidate = z.infer<typeof core>;
export type Reading = Omit<Candidate, "p95_ms" | "cost_usd"> & {
  p95: number | null;
  costCents: number | null;
};

export function normalize(name: string) {
  return name.trim().toLowerCase();
}

function validMeasurement(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function cleanData(raw: unknown[], services: string[]) {
  const issues = {
    rejected: [] as string[],
    duplicates: [] as string[],
    conflicts: [] as string[],
    missingLatency: [] as string[],
    excludedCosts: [] as string[],
    missingDays: [] as string[],
  };
  const groups = new Map<string, Candidate[]>();
  const rows: Reading[] = [];

  raw.forEach((input, index) => {
    const result = core.safeParse(input);
    if (!result.success) {
      const issue = result.error.issues[0];
      issues.rejected.push(
        `Row ${index + 1} · ${issue.path.join(".")} ${issue.message}`,
      );
      return;
    }
    const row = result.data;
    const name = normalize(row.service);
    if (!services.includes(name)) {
      issues.rejected.push(`Row ${index + 1} · Unknown service`);
      return;
    }
    const key = `${name} · ${row.date}`;
    const group = groups.get(key) ?? [];
    if (
      group.some((other) =>
        (Object.keys(row) as (keyof Candidate)[]).every((field) =>
          Object.is(other[field], row[field]),
        ),
      )
    ) {
      issues.duplicates.push(key);
      return;
    }
    group.push(row);
    groups.set(key, group);
  });

  for (const [key, group] of groups) {
    // Prefer a single exact canonical spelling. Ambiguous ties stay quarantined.
    const candidates =
      group.length === 1
        ? group
        : group.filter((r) => r.service === normalize(r.service));
    const winner = candidates.length === 1 ? candidates[0] : undefined;
    for (const row of group) {
      if (row !== winner) issues.conflicts.push(`${row.service} · ${row.date}`);
    }
    if (!winner) continue;
    const { date, service, region, requests, errors, p95_ms, cost_usd } =
      winner;
    const p95 = validMeasurement(p95_ms) ? p95_ms : null;
    const cents = validMeasurement(cost_usd) ? Math.round(cost_usd * 100) : NaN;
    const costCents = Number.isSafeInteger(cents) ? cents : null;
    if (p95 === null) issues.missingLatency.push(key);
    if (costCents === null)
      issues.excludedCosts.push(
        `${key} · ${String(cost_usd ?? "missing")} USD`,
      );
    rows.push({
      date,
      service: normalize(service),
      region,
      requests,
      errors,
      p95,
      costCents,
    });
  }

  rows.sort((a, b) => a.date.localeCompare(b.date));
  const startDate = rows[0]?.date;
  const endDate = rows.at(-1)?.date;
  if (!startDate || !endDate)
    throw new Error("No usable observations in snapshot");
  const dates = calendar(startDate, endDate);
  const observed = new Set(rows.map((r) => `${r.service} · ${r.date}`));
  for (const service of services) {
    for (const date of dates) {
      const key = `${service} · ${date}`;
      if (!observed.has(key)) issues.missingDays.push(key);
    }
  }
  const quality = {
    raw: raw.length,
    accepted: rows.length,
    issues,
    explanations,
  };
  return { rows, services, startDate, endDate, quality };
}

export type Dataset = ReturnType<typeof cleanData>;
