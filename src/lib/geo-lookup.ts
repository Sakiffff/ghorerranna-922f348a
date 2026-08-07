// Stronger place lookup for admin onboarding.
// Strategy: local zone list → OSM Nominatim (a few query shapes) → Photon.
// Purely additive: it only resolves coordinates for text typed now, so
// already-saved chef locations are never touched.
import { coordsForArea } from "@/lib/zones";

export type PlaceHit = {
  display_name: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
};

/** Common Bangla/English spellings & transliterations of popular places. */
const SPELLINGS: Record<string, string> = {
  puran: "Old Dhaka",
  "puran dhaka": "Old Dhaka",
  "purana dhaka": "Old Dhaka",
  "purano dhaka": "Old Dhaka",
  "purаn dhaka": "Old Dhaka",
  "old town": "Old Dhaka",
  "old dhaka": "Old Dhaka",
  "nayapaltan": "Paltan",
  "naya paltan": "Paltan",
  bashundhara: "Bashundhara R/A",
  "bashundhara ra": "Bashundhara R/A",
  niketan: "Niketon",
  baridhara: "Baridhara",
  "baridhara dohs": "Baridhara",
  gulsan: "Gulshan",
  gulshan1: "Gulshan",
  gulshan2: "Gulshan",
  dhanmondhi: "Dhanmondi",
  danmondi: "Dhanmondi",
  mirpu: "Mirpur",
  uttora: "Uttara",
  mohakhali: "Mohakhali",
  jatrabari: "Jatrabari",
  sadarghat: "Old Dhaka",
  chawkbazar: "Old Dhaka",
  islampur: "Old Dhaka",
  bangshal: "Old Dhaka",
  "tanti bazar": "Old Dhaka",
  nazira: "Old Dhaka",
  "nazira bazar": "Old Dhaka",
};

function normalise(q: string): string {
  return q.toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
}

/** Expand a typed area into several query shapes worth trying. */
export function queryVariants(raw: string): string[] {
  const q = normalise(raw);
  const out: string[] = [];
  const push = (s: string) => {
    const v = s.trim();
    if (v.length >= 3 && !out.includes(v)) out.push(v);
  };

  const mapped = SPELLINGS[q];
  if (mapped) push(mapped);

  push(q);
  if (!/dhaka/.test(q)) push(`${q}, Dhaka`);
  push(`${q}, Bangladesh`);
  // "puran dhaka" → "dhaka"; "banasree block c" → "banasree"
  const stripped = q.replace(/\b(puran|purana|purano|old|new|naya|nayo)\b/g, "").trim();
  if (stripped && stripped !== q) push(`${stripped}, Dhaka`);
  const firstTwo = q.split(" ").slice(0, 2).join(" ");
  if (firstTwo !== q) push(`${firstTwo}, Dhaka`);
  const first = q.split(" ")[0];
  if (first !== q) push(`${first}, Dhaka`);
  return out;
}

async function nominatim(q: string, limit: number): Promise<PlaceHit[]> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=${limit}&countrycodes=bd&q=${encodeURIComponent(q)}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as PlaceHit[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string>;
};

/** Photon (also OSM data, different indexer) catches names Nominatim misses. */
async function photon(q: string, limit: number): Promise<PlaceHit[]> {
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?limit=${limit}&lat=23.78&lon=90.4&q=${encodeURIComponent(q)}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { features?: PhotonFeature[] };
    return (json.features ?? [])
      .filter((f) => (f.properties?.countrycode ?? "BD") === "BD" && f.geometry?.coordinates)
      .map((f) => {
        const p = f.properties ?? {};
        const [lon, lat] = f.geometry!.coordinates!;
        const label = [p.name, p.district, p.city, p.state, p.country].filter(Boolean).join(", ");
        return {
          display_name: label || p.name || q,
          lat: String(lat),
          lon: String(lon),
          address: {
            suburb: p.district ?? "",
            city: p.city ?? "",
            town: p.city ?? "",
            neighbourhood: p.name ?? "",
          },
        } satisfies PlaceHit;
      });
  } catch {
    return [];
  }
}

/** Suggestions for the dropdown — tries several query shapes and both providers. */
export async function searchPlaces(raw: string, limit = 6): Promise<PlaceHit[]> {
  const variants = queryVariants(raw);
  const seen = new Set<string>();
  const hits: PlaceHit[] = [];
  const add = (list: PlaceHit[]) => {
    for (const h of list) {
      const key = `${Number(h.lat).toFixed(4)},${Number(h.lon).toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push(h);
    }
  };

  for (const v of variants.slice(0, 3)) {
    add(await nominatim(v, limit));
    if (hits.length >= limit) return hits.slice(0, limit);
  }
  for (const v of variants.slice(0, 2)) {
    add(await photon(v, limit));
    if (hits.length >= limit) return hits.slice(0, limit);
  }
  return hits.slice(0, limit);
}

/** Resolve coordinates for a free-typed area name. */
export async function lookupCoords(raw: string): Promise<[number, number] | null> {
  const q = normalise(raw);
  if (q.length < 3) return null;
  const mapped = SPELLINGS[q];
  const local = coordsForArea(mapped ?? q);
  if (local) return local;
  const hits = await searchPlaces(raw, 1);
  const first = hits[0];
  if (!first) return null;
  const lat = Number(first.lat);
  const lng = Number(first.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}
