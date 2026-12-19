const day = 86_400_000;

export function shift(date: string, days: number) {
  return new Date(Date.parse(date) + days * day).toISOString().slice(0, 10);
}

export function dayCount(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / day + 1;
}

export function calendar(start: string, end: string) {
  return Array.from({ length: dayCount(start, end) }, (_, i) =>
    shift(start, i),
  );
}
