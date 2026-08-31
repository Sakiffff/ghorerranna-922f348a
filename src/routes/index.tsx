import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { AuthPanel } from "@/components/auth-panel";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GhorerRanna — automate your meals, forever." },
      {
        name: "description",
        content:
          "Sign up once and a local home chef takes care of your everyday meals. No cooking, no ordering, no deciding.",
      },
      { property: "og:title", content: "GhorerRanna — automate your meals, forever." },
      {
        property: "og:description",
        content: "Sign up once and a local home chef takes care of your everyday meals. No cooking, no ordering, no deciding.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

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

  return (
    <div className="flex min-h-screen flex-col bg-white font-ui">
      <header className="px-6 py-4">
        <div className="mx-auto flex max-w-sm items-center gap-2">
          <img src={logo} alt="" className="h-8 w-8 rounded-[6px] object-contain" />
          <span className="text-[15px] font-semibold text-ink">GhorerRanna</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-8">
        <AuthPanel />
      </main>

      <footer className="px-6 pb-6">
        <nav className="mx-auto flex max-w-sm items-center justify-center gap-4 text-[12px] text-ink-subtle">
          <Link
            to="/privacy"
            className="rounded-[6px] transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Privacy Policy
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            to="/terms"
            className="rounded-[6px] transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Terms of Service
          </Link>
        </nav>
      </footer>
    </div>
  );
}
