import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { CalendarCheck, ChefHat, Clock } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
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
    <div className="min-h-screen bg-white font-ui">
      <header className="border-b border-line px-6 py-4">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <img src={logo} alt="" className="h-8 w-8 rounded-[6px] object-contain" />
          <span className="text-[15px] font-semibold text-ink">GhorerRanna</span>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-65px)] w-full max-w-md flex-col justify-center px-6 py-12">
        <h1 className="font-ui text-[26px] font-semibold leading-[1.25] tracking-[-0.01em] text-ink">
          Sign up to automate your meals forever.
        </h1>
        <p className="mt-3 text-[15px] leading-[1.55] text-ink-muted">
          Tell us what your household needs. We’ll arrange your everyday meals from a local home chef.
        </p>

        <ul className="mt-8 space-y-4">
          {[
            { icon: CalendarCheck, text: "Set it up once — meals every single day" },
            { icon: ChefHat, text: "Cooked fresh by a home chef near you" },
            { icon: Clock, text: "You never order, choose or cook again" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border border-line bg-surface-muted">
                <Icon className="h-4 w-4 text-brand" />
              </span>
              <span className="text-[14px] leading-[1.5] text-ink">{text}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 space-y-3">
          <GoogleSignInButton />
          <Link to="/auth" search={{ tab: "signup" }} className="block">
            <span className="flex h-12 w-full items-center justify-center rounded-[8px] bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover active:bg-brand-hover">
              Continue with email
            </span>
          </Link>
        </div>

        <p className="mt-4 text-center text-[13px] text-ink-muted">
          One account — sign in or sign up, it works both ways.
        </p>

        <Link
          to="/chefs"
          className="mx-auto mt-6 block w-fit rounded-[6px] px-2 py-1 text-[13px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {chefCount ? `Browse ${chefCount} home chefs` : "Browse our home chefs"}
        </Link>
      </main>
    </div>
  );
}
