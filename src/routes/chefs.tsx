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
    <div className="min-h-screen bg-white font-ui pb-16">
      <header className="sticky top-0 z-20 border-b border-line bg-white px-6 py-3">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <Link
            to="/"
            aria-label="Back"
            className="grid h-8 w-8 place-items-center rounded-[8px] border border-line text-ink-muted transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-ui text-[16px] font-semibold text-ink">Home chefs</h1>
            <p className="text-[12px] text-ink-subtle">
              {loading ? "Loading…" : `${chefs.length} chefs already on GhorerRanna`}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-6 py-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {chefs.map((c) => (
            <button
              key={c.id}
              onClick={() => setOpen(c)}
              className="flex items-center gap-3 rounded-[10px] border border-line bg-white p-4 text-left transition-colors duration-150 hover:border-line-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <img
                src={getChefAvatarUrl(c.photo_url)}
                alt={c.name ?? "Home chef"}
                loading="lazy"
                className="h-12 w-12 shrink-0 rounded-full object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-ink">{c.name ?? "Home chef"}</p>
                <p className="mt-1 flex items-center gap-1 truncate text-[12.5px] text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 shrink-0" /> {c.area || "Dhaka"}
                </p>
                {(c.rating_count ?? 0) > 0 && (
                  <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-muted">
                    <Star className="h-3.5 w-3.5 shrink-0 fill-brand text-brand" />
                    <span className="font-medium text-ink">{Number(c.rating ?? 0).toFixed(1)}</span>
                    <span className="text-ink-subtle">({c.rating_count})</span>
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>

        {!loading && chefs.length === 0 && (
          <p className="py-16 text-center text-[13.5px] text-ink-subtle">No chefs to show yet.</p>
        )}
      </main>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-[400px] rounded-[12px] border-line bg-white p-6 font-ui shadow-lg">
          <DialogHeader>
            <DialogTitle className="sr-only">{open?.name ?? "Home chef"}</DialogTitle>
          </DialogHeader>
          {open && (
            <div className="text-center">
              <img
                src={getChefAvatarUrl(open.photo_url)}
                alt={open.name ?? "Home chef"}
                className="mx-auto h-20 w-20 rounded-full object-cover"
              />
              <p className="mt-4 text-[17px] font-semibold text-ink">{open.name ?? "Home chef"}</p>
              <p className="mt-1 flex items-center justify-center gap-1 text-[13px] text-ink-muted">
                <MapPin className="h-3.5 w-3.5" /> {open.area || "Dhaka"}
              </p>
              {(open.rating_count ?? 0) > 0 && (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] border border-line bg-surface-muted px-2.5 py-1 text-[12.5px] text-ink">
                  <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                  {Number(open.rating ?? 0).toFixed(1)} · {open.rating_count} reviews
                </p>
              )}
              {open.bio && <p className="mt-4 text-[13.5px] leading-[1.55] text-ink-muted">{open.bio}</p>}
              {open.verified && (
                <p className="mt-4 text-[12px] font-medium text-brand">Verified home chef</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
