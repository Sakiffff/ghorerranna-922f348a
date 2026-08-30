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
    <div className="min-h-screen bg-white pb-16">
      <header className="px-5 pt-6">
        <img src={logo} alt="GhorerRanna" className="h-10 w-10 rounded-xl object-contain" />
      </header>

      <main className="mx-auto w-full max-w-md px-6 pt-8">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#F09602]/10">
          <CheckCircle2 className="h-6 w-6 text-[#F09602]" />
        </span>
        <h1 className="mt-5 font-display text-[28px] font-bold leading-tight tracking-tight text-neutral-900">
          Your meals are almost automated.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-neutral-500">
          We’re still in beta, so connecting you with a local home chef is currently done manually.
        </p>

        <div className="mt-5 space-y-2.5 rounded-2xl bg-neutral-50 p-4">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#F09602]" />
            <p className="text-[13px] text-neutral-700">
              We usually take up to 24 hours to connect you with a chef.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#F09602]" />
            <p className="text-[13px] text-neutral-700">
              If we don’t reach out within that time, you’ve been moved to our waitlist.
            </p>
          </div>
        </div>

        <div className="mt-7 rounded-2xl border border-neutral-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#F09602]">Your setup</p>
          <p className="mt-2 text-[15px] font-bold text-neutral-900">
            {people} {people === 1 ? "person" : "people"} · {signup.plates_per_day} plates/day
          </p>
          <p className="mt-0.5 text-[13px] text-neutral-500">
            {signup.duration_days === 15 ? "15 days" : "1 month"} · {signup.diet} diet ·{" "}
            {formatBDT(signup.price_total)}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              ["Breakfast", signup.breakfast_time],
              ["Lunch", signup.lunch_time],
              ["Dinner", signup.dinner_time],
            ].map(([label, t]) => (
              <div key={label as string} className="rounded-xl bg-neutral-50 py-2">
                <p className="text-[10px] font-semibold uppercase text-neutral-400">{label}</p>
                <p className="text-[12.5px] font-bold text-neutral-800">{fmtTime(t as string | null)}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-8 text-[14px] font-semibold text-neutral-800">
          In the meantime, explore the home chefs already on GhorerRanna.
        </p>
        <Link to="/chefs" className="mt-3 block">
          <Button className="h-14 w-full rounded-2xl bg-[#F09602] text-[16px] font-bold text-white hover:bg-[#d98701]">
            Browse {chefCount ?? ""} chefs
          </Button>
        </Link>
      </main>
    </div>
  );
}
