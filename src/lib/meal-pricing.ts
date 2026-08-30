// Placeholder pricing for the daily meal subscription. Easy to change later —
// everything the UI shows is derived from these numbers.

export const MEAL_PRICING = {
  /** Taka per plate, per day, for small households (1–2 plates). */
  perPlatePerDay: 333,
  /** Discounted taka per plate, per day, once 3+ plates are ordered daily. */
  perPlatePerDayBulk: 250,
  /** Plate count at which the bulk rate kicks in. */
  bulkFromPlates: 3,
  durations: [
    { days: 15, label: "15 Days" },
    { days: 30, label: "1 Month" },
  ] as const,
};

export function ratePerPlatePerDay(plates: number): number {
  return plates >= MEAL_PRICING.bulkFromPlates
    ? MEAL_PRICING.perPlatePerDayBulk
    : MEAL_PRICING.perPlatePerDay;
}

/** Total price for a subscription. plates = plates per day. */
export function subscriptionPrice(plates: number, days: number): number {
  return Math.round(plates * days * ratePerPlatePerDay(plates));
}

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}
