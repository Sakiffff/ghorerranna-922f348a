import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getChefAvatarUrl } from "@/lib/chef-photo";
import { ArrowLeft, MapPin, Star } from "lucide-react";

export const Route = createFileRoute("/chefs")({
  head: () => ({
    meta: [
      { title: "Home chefs on GhorerRanna" },
      { name: "description", content: "Meet the real home chefs already cooking with GhorerRanna across Dhaka." },
      { property: "og:title", content: "Meet our home chefs — GhorerRanna" },
      { property: "og:description", content: "Real home chefs already joining the GhorerRanna network." },
    ],
  }),
  component: ChefsPage,
});

type PublicChef = {
  id: string;
  name: string | null;
  area: string | null;
  bio: string | null;
  photo_url: string | null;
  rating: number | null;
  rating_count: number | null;
  verified: boolean | null;
};

function ChefsPage() {
  const [chefs, setChefs] = useState<PublicChef[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<PublicChef | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("chefs_public")
        .select("id, name, area, bio, photo_url, rating, rating_count, verified")
        .order("created_at", { ascending: false });
      if (!alive) return;
      setChefs((data ?? []) as PublicChef[]);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white pb-16">
      <header className="sticky top-0 z-20 border-b border-neutral-100 bg-white/95 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <Link
            to="/"
            aria-label="Back"
            className="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 text-neutral-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-[18px] font-bold text-neutral-900">Home chefs</h1>
            <p className="text-[11.5px] text-neutral-400">
              {loading ? "Loading…" : `${chefs.length} chefs already on GhorerRanna`}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-5 py-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {chefs.map((c) => (
            <button
              key={c.id}
              onClick={() => setOpen(c)}
              className="flex items-center gap-3.5 rounded-2xl border border-neutral-200 p-3.5 text-left transition-colors hover:border-[#F09602]/60"
            >
              <img
                src={getChefAvatarUrl(c.photo_url)}
                alt={c.name ?? "Home chef"}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-full object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-neutral-900">{c.name ?? "Home chef"}</p>
                <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-neutral-500">
                  <MapPin className="h-3 w-3 shrink-0" /> {c.area || "Dhaka"}
                </p>
                {(c.rating_count ?? 0) > 0 && (
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold text-neutral-600">
                    <Star className="h-3 w-3 fill-[#F09602] text-[#F09602]" /> {Number(c.rating ?? 0).toFixed(1)}
                    <span className="font-normal text-neutral-400">({c.rating_count})</span>
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>

        {!loading && chefs.length === 0 && (
          <p className="py-16 text-center text-[13px] text-neutral-400">No chefs to show yet.</p>
        )}
      </main>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-[420px] rounded-3xl bg-white p-6">
          <DialogHeader>
            <DialogTitle className="sr-only">{open?.name ?? "Home chef"}</DialogTitle>
          </DialogHeader>
          {open && (
            <div className="text-center">
              <img
                src={getChefAvatarUrl(open.photo_url)}
                alt={open.name ?? "Home chef"}
                className="mx-auto h-24 w-24 rounded-full object-cover"
              />
              <p className="mt-3 font-display text-[20px] font-bold text-neutral-900">{open.name ?? "Home chef"}</p>
              <p className="mt-1 flex items-center justify-center gap-1 text-[13px] text-neutral-500">
                <MapPin className="h-3.5 w-3.5" /> {open.area || "Dhaka"}
              </p>
              {(open.rating_count ?? 0) > 0 && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#F09602]/10 px-3 py-1 text-[12px] font-bold text-neutral-800">
                  <Star className="h-3.5 w-3.5 fill-[#F09602] text-[#F09602]" />
                  {Number(open.rating ?? 0).toFixed(1)} · {open.rating_count} reviews
                </p>
              )}
              {open.bio && <p className="mt-4 text-[13.5px] leading-relaxed text-neutral-600">{open.bio}</p>}
              {open.verified && (
                <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-wide text-[#F09602]">
                  Verified home chef
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
