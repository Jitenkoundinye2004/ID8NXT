"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Activity, Database, ShieldCheck, SearchX } from "lucide-react";
import type { Usage } from "@/lib/usage";
import { dateLabel } from "@/lib/format";
import { Filters } from "./filters";
import { MetricCards } from "./metric-cards";
import { Insight } from "./insight";
import { ServiceChart } from "./service-chart";
import { ServiceTable } from "./service-table";
import { DataQuality } from "./data-quality";

export function Loading() {
  return (
    <div
      role="status"
      className="shell space-y-5 py-8 motion-safe:animate-pulse"
    >
      <span className="sr-only">Loading usage…</span>
      {[60, 150, 90, 320].map((height) => (
        <div
          key={height}
          style={{ height }}
          className="rounded-xl bg-slate-200"
        />
      ))}
    </div>
  );
}

type Result = { key: string; data?: Usage; error?: string };

export function Dashboard() {
  const params = useSearchParams();
  const query = params.toString();
  const [attempt, setAttempt] = useState(0);
  const key = query + "#" + attempt;
  const [result, setResult] = useState<Result>();
  const disclosure = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/usage?" + query, {
          signal: controller.signal,
        });
        const json = await response.json();
        if (!controller.signal.aborted)
          setResult(
            response.ok
              ? { key, data: json }
              : { key, error: json.error || "Usage is unavailable." },
          );
      } catch {
        if (!controller.signal.aborted)
          setResult({
            key,
            error:
              "Could not reach the usage API. Check your connection and retry.",
          });
      }
    }
    load();
    return () => controller.abort();
  }, [query, key]);

  function update(changes: Record<string, string>, replace = false) {
    const next = new URLSearchParams(window.location.search);
    for (const [field, value] of Object.entries(changes)) {
      if (value) next.set(field, value);
      else next.delete(field);
    }
    const url = next.size ? "/?" + next : "/";
    if (url === window.location.pathname + window.location.search) return;
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }

  function reset() {
    window.history.pushState(null, "", "/");
    window.scrollTo(0, 0);
  }

  function investigate(service: string) {
    update({ service, q: "" });
    window.scrollTo(0, 0);
  }

  function showQuality() {
    const section = disclosure.current;
    if (!section) return;
    section.open = true;
    section.querySelector("summary")?.focus();
    section.scrollIntoView({ block: "center" });
  }

  const data = result?.data;
  if (!data) {
    if (!result?.error || result.key !== key) return <Loading />;
    return (
      <main className="shell py-24">
        <div role="alert" className="panel p-8">
          <h1>Couldn’t load Service Pulse</h1>
          <p className="my-4">{result.error}</p>
          <button
            className="control mr-3"
            onClick={() => setAttempt(attempt + 1)}
          >
            Retry
          </button>
          {query && (
            <button className="control" onClick={reset}>
              Reset filters
            </button>
          )}
        </div>
      </main>
    );
  }

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="shell flex h-16 items-center justify-between">
          <div className="flex shrink-0 items-center gap-2.5 text-[19px] font-semibold tracking-[-.04em]">
            <span className="grid size-8 place-items-center rounded-[9px] bg-brand text-white">
              <Activity size={21} strokeWidth={2.5} />
            </span>
            Service Pulse
          </div>
          <div className="flex items-center gap-5 text-[13px] text-muted">
            <span className="flex items-center gap-2">
              <Database size={15} className="hidden sm:block" />
              <span className="text-right">
                <span className="max-[365px]:block">Data through </span>
                {dateLabel(data.metadata.endDate, true)}
              </span>
            </span>
            <button
              onClick={showQuality}
              className="hidden items-center gap-2 border-l border-line pl-5 font-medium text-ink hover:text-brand sm:flex"
            >
              <ShieldCheck size={17} className="text-brand" />
              Data quality
            </button>
          </div>
        </div>
      </header>
      <main className="shell pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4 pt-7 pb-6">
          <div>
            <h1>Operations overview</h1>
            <p className="mt-1 text-muted">
              Monitor service health, traffic, and spending.
            </p>
          </div>
          <Filters data={data} update={update} reset={reset} />
        </div>
        <div
          aria-busy={result.key !== key}
          className="space-y-5 aria-busy:opacity-60"
        >
          {!data.summary.observations ? (
            <section
              className="panel grid justify-items-center gap-3 px-6 py-16 text-center"
              role="status"
            >
              <SearchX size={30} className="text-muted" />
              <h2>No matching observations</h2>
              <p className="text-muted">
                {data.summary.expected > 0
                  ? "No data was reported for this selection. Traffic is unknown."
                  : "Try a different service name or clear the service filter."}
              </p>
              <button className="control" onClick={reset}>
                Reset filters
              </button>
            </section>
          ) : (
            <>
              <MetricCards data={data} />
              <Insight
                data={data}
                investigate={investigate}
                expandRange={(startDate) => update({ startDate })}
              />
              <ServiceChart key={data.filters.service} data={data} />
              <ServiceTable rows={data.breakdown} investigate={investigate} />
            </>
          )}
          <DataQuality ref={disclosure} quality={data.datasetQuality} />
        </div>
      </main>
    </>
  );
}
