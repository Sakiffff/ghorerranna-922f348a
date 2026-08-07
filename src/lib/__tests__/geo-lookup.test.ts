import { describe, it, expect } from "vitest";
import { queryVariants } from "@/lib/geo-lookup";
describe("queryVariants", () => {
  it("maps Puran Dhaka to Old Dhaka first", () => {
    expect(queryVariants("Puran Dhaka")[0]).toBe("Old Dhaka");
  });
  it("adds Dhaka/Bangladesh fallbacks", () => {
    const v = queryVariants("banasree block c");
    expect(v).toContain("banasree block c, Dhaka");
    expect(v.some((x) => x.startsWith("banasree,"))).toBe(true);
  });
});
