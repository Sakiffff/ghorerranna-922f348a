import { createServerFn } from "@tanstack/react-start";

export const PLATFORM_FEE_TK = 9;

// Public on purpose: this only returns the platform's own bKash number shown to
// every customer at checkout plus the flat platform fee. Requiring auth here made
// the call throw a raw 401 Response ("Error: [object Response]") whenever it ran
// before the session was hydrated (or for guests), blanking the screen.
export const getAdminBkash = createServerFn({ method: "GET" }).handler(async () => {
  return {
    number: process.env.ADMIN_BKASH_NUMBER ?? "",
    platformFee: PLATFORM_FEE_TK,
  };
});
