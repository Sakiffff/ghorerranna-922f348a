// Pricing for the daily meal subscription. Everything the UI shows is
// derived from these numbers — change here and the whole flow follows.

export type HouseholdTier = "individual" | "couple" | "family";

export const MEAL_PRICING = {
  durations: [
    { days: 15, label: "15 Days" },
    { days: 30, label: "1 Month" },
  ] as const,
  /** Total taka per tier per duration. */
  prices: {
    individual: { 15: 6000, 30: 10000 },
    couple: { 15: 11000, 30: 18000 },
    family: { 15: 18000, 30: 30000 },
  } satisfies Record<HouseholdTier, Record<15 | 30, number>>,
  /** Shown on the 1 Month option. */
  saveBadge: {
    individual: "Save 16%",
    couple: "Save 18%",
    family: "Save 16%",
  } satisfies Record<HouseholdTier, string>,
  maxPeople: 4,
};

export const TIER_LABELS: Record<HouseholdTier, string> = {
  individual: "Individual Plan",
  couple: "Couple Plan",
  family: "Family Plan",
};

/** Household size → pricing tier. Returns null for 0 or above max. */
export function householdTier(people: number): HouseholdTier | null {
  if (people < 1 || people > MEAL_PRICING.maxPeople) return null;
  if (people === 1) return "individual";
  if (people === 2) return "couple";
  return "family";
}

/** Total price for a subscription. plates = people eating (1–4). */
export function subscriptionPrice(plates: number, days: number): number {
  const tier = householdTier(plates);
  if (!tier) return 0;
  const duration = days <= 15 ? 15 : 30;
  return MEAL_PRICING.prices[tier][duration];
}

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}
