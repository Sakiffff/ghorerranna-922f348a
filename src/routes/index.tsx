import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CalendarCheck, ChefHat, Clock } from "lucide-react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GhorerRanna — Automate your daily meals" },
      {
        name: "description",
        content:
          "Sign up once and a local home chef takes care of your everyday meals. No cooking, no ordering, no deciding.",
      },
      { property: "og:title", content: "Automate your meals forever — GhorerRanna" },
      {
        property: "og:description",
        content: "Tell us what your household needs. We arrange your everyday meals from a local home chef.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [chefCount, setChefCount] = useState<number | null>(null);

  // Signed-in users go straight into (or back to) their meal setup.
  useEffect(() => {
    if (loading || !user) return;
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("meal_signups")
        .select("id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (!alive) return;
      navigate({ to: data && data.length > 0 ? "/plan" : "/setup", replace: true });
    })();
    return () => {
      alive = false;
    };
  }, [user, loading, navigate]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { count } = await supabase
        .from("chefs_public")
        .select("id", { count: "exact", head: true });
      if (alive) setChefCount(count ?? null);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <header className="px-5 pt-6">
        <img src={logo} alt="GhorerRanna" className="h-10 w-10 rounded-xl object-contain" />
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-88px)] w-full max-w-md flex-col justify-center px-6 pb-16">
        <h1 className="font-display text-[34px] font-bold leading-[1.15] tracking-tight text-neutral-900">
          Sign up to automate your meals forever.
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-neutral-500">
          Tell us what your household needs. We’ll arrange your everyday meals from a local home chef.
        </p>

        <div className="mt-9 space-y-3">
          {[
            { icon: CalendarCheck, text: "Set it up once — meals every single day" },
            { icon: ChefHat, text: "Cooked fresh by a home chef near you" },
            { icon: Clock, text: "You never order, choose or cook again" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F09602]/10">
                <Icon className="h-[18px] w-[18px] text-[#F09602]" />
              </span>
              <span className="text-[14px] text-neutral-700">{text}</span>
            </div>
          ))}
        </div>

        <Link to="/auth" className="mt-10 block">
          <Button
            size="lg"
            className="h-14 w-full rounded-2xl bg-[#F09602] text-[16px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(240,150,2,0.9)] hover:bg-[#d98701]"
          >
            Sign Up
          </Button>
        </Link>

        <Link
          to="/chefs"
          className="mt-5 text-center text-[13px] font-semibold text-neutral-400 underline decoration-neutral-200 underline-offset-4"
        >
          {chefCount ? `Browse ${chefCount} home chefs` : "Browse our home chefs"}
        </Link>
      </main>
    </div>
  );
}
