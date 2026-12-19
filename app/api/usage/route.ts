import { dataset } from "@/lib/data";
import { parseFilters, usage } from "@/lib/usage";

export function GET(request: Request) {
  const filters = parseFilters(new URL(request.url).searchParams, dataset);
  if (!filters.success) {
    const { path, message } = filters.error.issues[0];
    return Response.json(
      { error: [path.join("."), message].filter(Boolean).join(" · ") },
      { status: 400 },
    );
  }
  return Response.json(usage(dataset, filters.data));
}
