import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Layers,
  RotateCcw,
  Search,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import type { Usage } from "@/lib/usage";
import { shift } from "@/lib/dates";
import { rangeLabel } from "@/lib/format";

type Props = {
  data: Usage;
  update: (changes: Record<string, string>, replace?: boolean) => void;
  reset: () => void;
};

export function Filters({ data, update, reset }: Props) {
  const params = useSearchParams();
  const editing = useRef(false);
  const search = useRef<HTMLInputElement>(null);
  // Let typing proceed synchronously while Next catches up with history updates.
  useEffect(() => {
    if (!search.current) return;
    const value = new URLSearchParams(window.location.search).get("q") ?? "";
    if (search.current.value !== value) search.current.value = value;
  }, [params]);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { metadata, filters } = data;

  function apply(startDate: string, endDate: string) {
    update({ startDate, endDate });
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      className="filters flex flex-wrap items-center gap-2.5"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label className="control min-w-0">
        <Search size={16} />
        <input
          aria-label="Search service names across the dashboard"
          type="search"
          className="w-32 min-w-0 flex-1 outline-none! placeholder:text-muted"
          placeholder="Search services"
          ref={search}
          defaultValue={params.get("q") ?? ""}
          onBlur={() => (editing.current = false)}
          onChange={(e) => {
            update({ q: e.target.value }, editing.current);
            editing.current = true;
          }}
        />
      </label>
      <label className="control relative max-sm:flex-1">
        <Layers size={16} />
        {filters.service ?? "All services"}
        <ChevronDown size={15} className="ml-auto" />
        <select
          aria-label="Service"
          value={filters.service ?? ""}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
          onChange={(e) => update({ service: e.target.value, q: "" })}
        >
          <option value="">All services</option>
          {data.services.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <div className="relative max-sm:static">
        <button
          ref={trigger}
          className="control"
          aria-label="Date range"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <CalendarDays size={16} />
          {rangeLabel(filters.startDate, filters.endDate)}
          <ChevronDown size={15} />
        </button>
        {open && (
          <>
            <div
              aria-hidden
              className="fixed inset-0 z-10"
              onClick={() => setOpen(false)}
            />
            <form
              className="panel absolute right-0 z-20 mt-2 grid w-80 max-w-full gap-4 p-4 shadow-lg!"
              aria-label="Custom dates"
              onSubmit={(e) => {
                e.preventDefault();
                const values = new FormData(e.currentTarget);
                apply(String(values.get("start")), String(values.get("end")));
              }}
            >
              <div className="grid grid-cols-3 gap-1">
                {[7, 14, metadata.days].map((days) => (
                  <button
                    key={days}
                    className="rounded-md bg-indigo-50 py-2 text-xs font-medium text-brand hover:bg-indigo-100"
                    type="button"
                    onClick={() =>
                      apply(shift(metadata.endDate, 1 - days), metadata.endDate)
                    }
                  >
                    {days === metadata.days ? "All" : "Last"} {days} days
                  </button>
                ))}
              </div>
              <DateFields data={data} />
              <button className="rounded-lg bg-brand py-2 text-sm font-medium text-white hover:bg-indigo-700">
                Apply dates
              </button>
            </form>
          </>
        )}
      </div>
      <button
        className="control px-2.5!"
        title="Reset filters"
        aria-label="Reset filters"
        onClick={reset}
        disabled={!params.size}
      >
        <RotateCcw size={16} />
      </button>
    </div>
  );
}

function DateFields({ data: { metadata, filters } }: { data: Usage }) {
  const [start, setStart] = useState(filters.startDate);
  return (
    <div className="grid gap-2">
      <label className="flex items-center justify-between">
        Start date
        <input
          className="control"
          name="start"
          type="date"
          required
          min={metadata.startDate}
          max={metadata.endDate}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label className="flex items-center justify-between">
        End date
        <input
          className="control"
          name="end"
          type="date"
          required
          min={start}
          max={metadata.endDate}
          defaultValue={filters.endDate}
        />
      </label>
    </div>
  );
}
