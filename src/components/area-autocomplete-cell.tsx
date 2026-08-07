import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { lookupCoords, searchPlaces, type PlaceHit } from "@/lib/geo-lookup";

type Hit = PlaceHit;

function shortArea(h: Hit): string {
  const a = h.address ?? {};
  return (
    a.suburb ||
    a.neighbourhood ||
    a.quarter ||
    a.city_district ||
    a.town ||
    a.village ||
    a.city ||
    h.display_name.split(",")[0] ||
    ""
  ).trim();
}

/** Look up coordinates for a free-typed area name (local zones first, then OSM + Photon). */
export async function geocodeArea(area: string): Promise<[number, number] | null> {
  return lookupCoords(area);
}


/**
 * Compact area input for table rows: suggests real places while typing and
 * resolves latitude/longitude silently in the background.
 */
export function AreaAutocompleteCell({
  value,
  onChange,
}: {
  value: string;
  onChange: (patch: { area: string; lat?: number | null; lng?: number | null }) => void;
}) {
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skip = useRef(false);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (skip.current) {
      skip.current = false;
      return;
    }
    const q = value.trim();
    if (q.length < 3) {
      setHits([]);
      return;
    }
    timer.current = setTimeout(async () => {
      const found = await searchPlaces(q, 6);
      setHits(found);
      if (found.length > 0) setOpen(true);
      // Keep coordinates in sync even if no suggestion is picked.
      const first = found[0];
      const c = first
        ? ([Number(first.lat), Number(first.lon)] as [number, number])
        : await geocodeArea(q);
      if (c && Number.isFinite(c[0])) onChange({ area: q, lat: c[0], lng: c[1] });
    }, 400);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative">
      <Input
        className="h-9"
        value={value}
        placeholder="Area, e.g. Savar"
        data-testid="bulk-area"
        onChange={(e) => onChange({ area: e.target.value, lat: null, lng: null })}
        onFocus={() => hits.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && hits.length > 0 && (
        <ul className="absolute z-50 mt-1 w-64 max-h-56 overflow-auto rounded-xl border bg-popover shadow-lg text-xs">
          {hits.map((h, i) => (
            <li key={`${h.lat}-${h.lon}-${i}`}>
              <button
                type="button"
                className="w-full text-left px-2.5 py-1.5 hover:bg-muted leading-snug"
                onClick={() => {
                  skip.current = true;
                  onChange({ area: shortArea(h) || h.display_name, lat: Number(h.lat), lng: Number(h.lon) });
                  setOpen(false);
                }}
              >
                {h.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
