import raw from "@/data/service-usage.json";
import { cleanData } from "./clean-data";

// The expected inventory lets us detect even a service missing for the entire month.
export const dataset = cleanData(raw, [
  "auth-api",
  "ledger",
  "media-resize",
  "notifications",
  "payments-api",
  "reports",
  "search",
  "web-gateway",
]);
