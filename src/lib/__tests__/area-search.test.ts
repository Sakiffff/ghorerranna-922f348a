import { describe, it, expect } from "vitest";
import { resolveAreaQuery, chefDistanceFrom } from "@/lib/area-search";

const chef = (id: string, area: string, lat?: number, lng?: number) => ({
  id,
  area,
  address: null,
  lat: lat ?? null,
  lng: lng ?? null,
});

const dishes = [
  { name: "Kacchi Biriyani", cuisine: "Bangladeshi", chef: chef("a", "Khilgaon", 23.7464, 90.4259) },
  { name: "Fuchka", cuisine: "Street", chef: chef("b", "Uttara", 23.8759, 90.3795) },
  { name: "Misti Doi", cuisine: "Dessert", chef: chef("c", "Rampura", 23.7644, 90.4254) },
];

describe("location-aware search", () => {
  it("treats a known neighbourhood as a location, not text", () => {
    const m = resolveAreaQuery("khilgaon", dishes);
    expect(m?.label).toBe("Khilgaon");
    expect(m?.coords).toBeTruthy();
  });

  it("keeps normal dish searches as text searches", () => {
    expect(resolveAreaQuery("biriyani", dishes)).toBeNull();
  });

  it("uses geocoded coordinates for places the zone list doesn't know", () => {
    const m = resolveAreaQuery("zzz nagar", dishes, [23.75, 90.42]);
    expect(m?.coords).toEqual([23.75, 90.42]);
  });

  it("orders every kitchen nearest to farthest from the searched area", () => {
    const m = resolveAreaQuery("khilgaon", dishes)!;
    const sorted = [...dishes].sort((x, y) => chefDistanceFrom(x.chef, m) - chefDistanceFrom(y.chef, m));
    expect(sorted.map((d) => d.chef.id)).toEqual(["a", "c", "b"]);
  });
});
