const ZERO_DECIMAL_CURRENCIES = new Set(["jpy", "krw", "vnd"]);

export function currencySymbol(currency: string): string {
  const parts = new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).formatToParts(0);
  return parts.find((p) => p.type === "currency")?.value ?? currency.toUpperCase();
}

/** Whole currency units -> minor units (respecting zero-decimal currencies). */
export function toMinorUnits(amount: number, currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase())
    ? Math.round(amount)
    : Math.round(amount * 100);
}

/** Minor units -> whole currency units (inverse of toMinorUnits), for editing. */
export function minorToMajorUnits(amountMinor: number, currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase())
    ? amountMinor
    : amountMinor / 100;
}

/** "125000 usd" -> "$1,250" (whole units; art prices are round numbers). */
export function formatPrice(amountMinor: number, currency: string): string {
  const code = currency.toUpperCase();
  const amount = ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase())
    ? amountMinor
    : amountMinor / 100;
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: code,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
