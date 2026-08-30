import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandedLoader } from "@/components/branded-loader";
import { formatBDT } from "@/lib/meal-pricing";
import { CheckCircle2, Clock, Users } from "lucide-react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Your meals are almost automated — GhorerRanna" },
      { name: "description", content: "We're matching you with a local home chef for your daily meals." },
      { property: "og:title", content: "Your meals are almost automated" },
      { property: "og:description", content: "We usually take up to 24 hours to connect you with a home chef." },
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

function fmtTime(t: string | null) {
  if (!t) return "—";
  const [h, m] = t.split(":");
  const hr = Number(h);
  const ampm = hr >= 12 ? "PM" : "AM";
  const h12 = hr % 12 === 0 ? 12 : hr % 12;
  return `${h12}:${m} ${ampm}`;
}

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
    <div className="min-h-screen bg-white font-ui pb-16">
      <header className="border-b border-line px-6 py-4">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <img src={logo} alt="" className="h-8 w-8 rounded-[6px] object-contain" />
          <span className="text-[15px] font-semibold text-ink">GhorerRanna</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-6 pt-8">
        <span className="grid h-10 w-10 place-items-center rounded-[8px] border border-line bg-surface-muted">
          <CheckCircle2 className="h-5 w-5 text-brand" />
        </span>
        <h1 className="mt-4 font-ui text-[22px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
          Your meals are almost automated.
        </h1>
        <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted">
          We’re still in beta, so connecting you with a local home chef is currently done manually.
        </p>

        <div className="mt-6 space-y-3 rounded-[10px] border border-line bg-surface-muted p-4">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
            <p className="text-[13.5px] leading-[1.5] text-ink">
              We usually take up to 24 hours to connect you with a chef.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
            <p className="text-[13.5px] leading-[1.5] text-ink">
              If we don’t reach out within that time, you’ve been moved to our waitlist.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-[10px] border border-line p-4">
          <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-subtle">Your setup</p>
          <p className="mt-2 text-[14.5px] font-semibold text-ink">
            {people} {people === 1 ? "person" : "people"} · 3 meals/day
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {signup.duration_days === 15 ? "15 days" : "1 month"} · {signup.diet} diet ·{" "}
            {formatBDT(signup.price_total)}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["Breakfast", signup.breakfast_time],
              ["Lunch", signup.lunch_time],
              ["Dinner", signup.dinner_time],
            ].map(([label, t]) => (
              <div key={label as string} className="rounded-[8px] border border-line py-2">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-ink-subtle">{label}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold text-ink">{fmtTime(t as string | null)}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-8 text-[14px] font-medium text-ink">
          In the meantime, explore the home chefs already on GhorerRanna.
        </p>
        <Link to="/chefs" className="mt-3 block">
          <Button className="h-12 w-full rounded-[8px] bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
            Browse {chefCount ?? ""} chefs
          </Button>
        </Link>
      </main>
    </div>
  );
}
