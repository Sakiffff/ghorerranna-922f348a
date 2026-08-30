import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandedLoader } from "@/components/branded-loader";
import { formatBDT } from "@/lib/meal-pricing";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "You're on our waitlist — GhorerRanna" },
      { name: "description", content: "We're matching you with a local home chef for your daily meals." },
      { property: "og:title", content: "You're on our waitlist" },
      { property: "og:description", content: "We're still in beta. Connecting you with a local home chef takes a little time." },
    ],
  }),
  component: PlanStatusPage,
});

type Signup = {
  id: string;
  adults: number;
  big_kids: number;
  little_kids: number;
  plates_per_day: number;
  duration_days: number;
  diet: string;
  price_total: number;
  breakfast_time: string | null;
  lunch_time: string | null;
  dinner_time: string | null;
  status: string;
};

function PlanStatusPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [signup, setSignup] = useState<Signup | null>(null);
  const [busy, setBusy] = useState(true);
  const [chefCount, setChefCount] = useState<number | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const [{ data }, { count }] = await Promise.all([
        supabase
          .from("meal_signups")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1),
        supabase.from("chefs_public").select("id", { count: "exact", head: true }),
      ]);
      if (!alive) return;
      const row = (data?.[0] as Signup | undefined) ?? null;
      setChefCount(count ?? null);
      setSignup(row);
      setBusy(false);
      if (!row) navigate({ to: "/setup", replace: true });
    })();
    return () => {
      alive = false;
    };
  }, [user, navigate]);

  if (loading || busy || !signup) return <BrandedLoader label="Loading your plan…" />;

  const people = signup.adults + signup.big_kids + signup.little_kids;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-8 font-ui">
      <main className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2">
          <img src={logo} alt="" className="h-8 w-8 rounded-[6px] object-contain" />
          <span className="text-[15px] font-semibold text-ink">GhorerRanna</span>
        </div>

        <div className="mt-8 text-center">
          <h1 className="text-[24px] font-semibold leading-[1.25] tracking-[-0.01em] text-ink">
            You're on our waitlist.
          </h1>
          <p className="mx-auto mt-3 max-w-[280px] text-[14px] leading-[1.55] text-ink-muted">
            We're still in beta. Connecting you with a local home chef takes a little time.
          </p>
        </div>

        <div className="mt-8 rounded-[10px] border border-line bg-surface-muted p-4 text-center">
          <p className="text-[14px] font-semibold text-ink">
            {people} {people === 1 ? "person" : "people"} · 3 meals/day
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {signup.duration_days === 15 ? "15 days" : "1 month"} · {signup.diet} diet · {formatBDT(signup.price_total)}
          </p>
        </div>

        <Link to="/chefs" className="mt-6 block">
          <Button className="h-12 w-full rounded-[8px] bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
            Browse {chefCount ?? ""} chefs
          </Button>
        </Link>

        <button
          type="button"
          onClick={() => supabase.auth.signOut().then(() => navigate({ to: "/auth", replace: true }))}
          className="mt-5 w-full text-center text-[13px] text-ink-muted underline-offset-2 transition-colors duration-150 hover:text-ink focus-visible:rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          Sign out
        </button>
      </main>
    </div>
  );
}
