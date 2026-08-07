// Area-aware search: when someone types a neighbourhood ("khilgaon"), we don't
// want to hard-filter the catalogue — every category should still show food,
// ordered by how close it is to that area. Categories with nothing local then
// naturally fall back to the nearest kitchens.
import { coordsForArea, ZONE_COORDS } from "@/lib/zones";

export type AreaMatch = { label: string; coords: [number, number] | null };

type ChefLike = { area?: string | null; address?: string | null; lat?: number | string | null; lng?: number | string | null };
type DishLike = { name?: string | null; cuisine?: string | null; chef: ChefLike };

const titleCase = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");

/**
 * Decide whether a search string is really a location query.
 * Returns the display label + centroid coords, or null for normal searches.
 */
export function resolveAreaQuery(
  query: string,
  dishes: DishLike[],
  geocoded?: [number, number] | null,
): AreaMatch | null {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return null;

  // Known Dhaka neighbourhood? (checked first so "khilgaon" always means a place)
  const knownName = Object.keys(ZONE_COORDS).find((name) => {
    const key = name.toLowerCase();
    return key === q || key.startsWith(q) || q.startsWith(key);
  });
  if (knownName) return { label: knownName, coords: ZONE_COORDS[knownName] };

  // If it looks like a dish or cuisine the user typed, keep the normal search.
  const looksLikeFood = dishes.some(
    (d) => (d.name ?? "").toLowerCase().includes(q) || (d.cuisine ?? "").toLowerCase().includes(q),
  );
  if (looksLikeFood) return null;

  // Or an area/address a listed kitchen actually sits in?
  const chef = dishes.find(
    (d) => (d.chef.area ?? "").toLowerCase().includes(q) || (d.chef.address ?? "").toLowerCase().includes(q),
  )?.chef;
  if (chef) {
    const lat = Number(chef.lat);
    const lng = Number(chef.lng);
    const coords: [number, number] | null =
      Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 ? [lat, lng] : coordsForArea(chef.area);
    return { label: titleCase(chef.area || query), coords: coords ?? geocoded ?? null };
  }

  const guessed = coordsForArea(q);
  if (guessed) return { label: titleCase(query), coords: guessed };
  // Anything else the geocoder managed to resolve (Puran Dhaka, Banasree block C…)
  if (geocoded) return { label: titleCase(query), coords: geocoded };
  return null;
}


const km = (a: [number, number], b: [number, number]) => {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const la1 = (a[0] * Math.PI) / 180;
  const la2 = (b[0] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/**
 * Distance (km) of a kitchen from the searched area.
 * Real coordinates win, so ordering is truly nearest → farthest; a kitchen whose
 * area text matches the query is treated as being in the area (0 km) only when
 * we have no coordinates for it. Unknown kitchens sink to the bottom.
 */
export function chefDistanceFrom(chef: ChefLike, match: AreaMatch): number {
  const label = match.label.toLowerCase();
  const area = (chef.area ?? "").toLowerCase();
  const address = (chef.address ?? "").toLowerCase();
  const first = label.split(/\s+/)[0];
  const nameMatch = first.length >= 3 && (area.includes(first) || address.includes(first));

  const lat = Number(chef.lat);
  const lng = Number(chef.lng);
  const chefCoords: [number, number] | null =
    Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 ? [lat, lng] : coordsForArea(chef.area);

  if (match.coords && chefCoords) {
    const d = km(match.coords, chefCoords);
    // Same-name kitchens shouldn't fall behind a slightly closer neighbour.
    return nameMatch ? Math.min(d, 0.5) : d;
  }
  if (nameMatch) return 0;
  return Number.POSITIVE_INFINITY;
}

