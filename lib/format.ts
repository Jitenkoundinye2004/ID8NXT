export const number = (n: number) => n.toLocaleString("en-US");
export const compact = (n: number, digits = 2) =>
  n.toLocaleString("en-US", {
    notation: "compact",
    maximumFractionDigits: digits,
  });
export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const percent = (n: number) => n.toFixed(2) + "%";
export function signed(n: number, unit: string) {
  if (n === 0) return "0.00" + unit;
  const magnitude = Math.abs(n);
  if (magnitude < 0.005) return (n < 0 ? "↓" : "↑") + " <0.01" + unit;
  return (n < 0 ? "−" : "+") + magnitude.toFixed(2) + unit;
}
export const dateLabel = (iso: string, year = false) =>
  new Date(iso).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
export function rangeLabel(start: string, end: string) {
  if (start === end) return dateLabel(start, true);
  return (
    dateLabel(start, start.slice(0, 4) !== end.slice(0, 4)) +
    " – " +
    dateLabel(end, true)
  );
}
