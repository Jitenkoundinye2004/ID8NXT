import type { Ref } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import type { Usage } from "@/lib/usage";

const labels = {
  duplicates: "Duplicates removed",
  conflicts: "Conflicting records quarantined",
  rejected: "Invalid records rejected",
  missingLatency: "Missing or invalid latency",
  excludedCosts: "Unverified costs excluded",
  missingDays: "Missing service-days",
};

export function DataQuality({
  quality,
  ref,
}: {
  quality: Usage["datasetQuality"];
  ref: Ref<HTMLDetailsElement>;
}) {
  const { raw, accepted, issues } = quality;
  const categories = (Object.keys(issues) as (keyof typeof issues)[]).filter(
    (key) => issues[key].length,
  );
  return (
    <details ref={ref} className="panel group">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-5">
        <ShieldCheck className="text-brand" size={20} />
        <span className="text-base font-semibold">Data quality</span>
        <span className="text-[13px] text-muted">
          Full dataset · {accepted} of {raw} records accepted
        </span>
        <ChevronDown className="ml-auto group-open:rotate-180" size={17} />
      </summary>
      <div className="divide-y divide-line border-t border-line px-5">
        {categories.map((key) => {
          const label = labels[key],
            detail = quality.explanations[key];
          return (
            <div
              key={key}
              className="grid items-baseline gap-2 py-4 md:grid-cols-[1fr_2fr]"
            >
              <h3 className="font-medium">
                {label} ({issues[key].length})
              </h3>
              <div>
                <p>{detail}</p>
                <p className="mt-1 text-[13px] text-muted">
                  {issues[key].join(" / ")}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </details>
  );
}
