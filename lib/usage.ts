import { z } from "zod";
import { aggregate, changes } from "./aggregate";
import { normalize, type Dataset } from "./clean-data";
import { calendar, dayCount, shift } from "./dates";
import { reliability } from "./insights";

export function parseFilters(params: URLSearchParams, data: Dataset) {
  const range = z
    .object({
      service: z
        .string()
        .transform(normalize)
        .refine((name) => data.services.includes(name), "Unknown service")
        .optional(),
      q: z.string().trim().default(""),
      startDate: z.iso
        .date("Expected a valid YYYY-MM-DD date")
        .default(data.startDate),
      endDate: z.iso
        .date("Expected a valid YYYY-MM-DD date")
        .default(data.endDate),
    })
    .refine(
      (f) => f.startDate <= f.endDate,
      "startDate must be on or before endDate",
    );
  return range.safeParse(Object.fromEntries(params));
}

type Filters = Extract<
  ReturnType<typeof parseFilters>,
  { success: true }
>["data"];

export function usage(data: Dataset, filters: Filters) {
  const { startDate, endDate, service, q } = filters;
  const names = data.services.filter(
    (s) => (!service || service === s) && s.includes(normalize(q)),
  );
  const matching = data.rows.filter((row) => names.includes(row.service));
  const rows = matching.filter(
    (row) => row.date >= startDate && row.date <= endDate,
  );
  const summary = aggregate(rows);
  const days = dayCount(startDate, endDate);
  const expected = names.length * days;
  // Bound the chart to the available snapshot, even for extremely wide API queries.
  const dates = calendar(
    startDate < data.startDate ? data.startDate : startDate,
    endDate > data.endDate ? data.endDate : endDate,
  );
  const daily = !rows.length
    ? []
    : dates.map((date) => ({
        date,
        ...aggregate(rows.filter((row) => row.date === date)),
      }));

  let comparison = null;
  if (
    rows.length &&
    rows.length === expected &&
    dayCount(data.startDate, startDate) > days
  ) {
    const from = shift(startDate, -days);
    const prior = matching.filter((r) => r.date >= from && r.date < startDate);
    if (prior.length === expected) {
      comparison = {
        days,
        startDate: from,
        endDate: shift(startDate, -1),
        ...changes(summary, aggregate(prior)),
      };
    }
  }
  const breakdown = names
    .flatMap((name) => {
      const readings = rows.filter((r) => r.service === name);
      if (!readings.length) return [];
      return [
        {
          service: name,
          region: [...new Set(readings.map((r) => r.region))].join(", "),
          ...aggregate(readings),
          latestP95:
            readings.at(-1)?.date === endDate
              ? (readings.at(-1)?.p95 ?? null)
              : null,
          reliability: reliability(readings, startDate, endDate),
        },
      ];
    })
    .sort(
      (a, b) =>
        (b.reliability?.change ?? -Infinity) -
        (a.reliability?.change ?? -Infinity),
    );

  const insights = breakdown.flatMap((row) =>
    row.reliability?.trend === "Worsening"
      ? [{ service: row.service, latestP95: row.latestP95, ...row.reliability }]
      : [],
  );

  return {
    metadata: {
      startDate: data.startDate,
      endDate: data.endDate,
      days: dayCount(data.startDate, data.endDate),
    },
    services: data.services,
    filters,
    summary: { ...summary, expected },
    comparison,
    daily,
    breakdown,
    insights,
    datasetQuality: data.quality,
  };
}

export type Usage = ReturnType<typeof usage>;
export type Service = Usage["breakdown"][number];
