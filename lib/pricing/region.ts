import "server-only";
import { cookies, headers } from "next/headers";

export const REGION_COOKIE = "scs-region";

/** Region codes that exist as rows in the `regions` table. */
const COUNTRY_REGIONS = new Set([
  "US", "GB", "IN", "DE", "FR", "IT", "ES", "NL", "IE", "AT", "BE", "PT", "FI",
]);

/** EU members not seeded as rows still resolve to the EU zone. */
const EU_MEMBERS = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
]);

export const SELECTABLE_REGIONS = [
  { code: "US", label: "United States", currency: "usd" },
  { code: "EU", label: "Europe (EUR)", currency: "eur" },
  { code: "GB", label: "United Kingdom", currency: "gbp" },
  { code: "IN", label: "India", currency: "inr" },
  { code: "WORLD", label: "International (USD)", currency: "usd" },
] as const;

function countryToRegion(country: string): string {
  const c = country.toUpperCase();
  if (COUNTRY_REGIONS.has(c)) return c;
  if (EU_MEMBERS.has(c)) return "EU";
  return "WORLD";
}

/**
 * Visitor region: explicit cookie override first, then request geo
 * (Vercel `x-vercel-ip-country`), then WORLD. Reads request data — callers
 * must live under Suspense (dynamic hole in the PPR shell).
 */
export async function resolveVisitorRegion(): Promise<string> {
  const store = await cookies();
  const override = store.get(REGION_COOKIE)?.value;
  if (override && SELECTABLE_REGIONS.some((r) => r.code === override)) {
    return override;
  }
  const headerList = await headers();
  const country =
    headerList.get("x-vercel-ip-country") ?? headerList.get("cf-ipcountry") ?? "";
  return country ? countryToRegion(country) : "WORLD";
}
