import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { AuthPanel } from "@/components/auth-panel";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { tab?: "signin" | "signup" } => ({
    tab: search.tab === "signin" ? "signin" : search.tab === "signup" ? "signup" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — GhorerRanna" },
      { name: "description", content: "Sign in to GhorerRanna and automate your everyday home-cooked meals." },
      { property: "og:title", content: "Sign in — GhorerRanna" },
      { property: "og:description", content: "Sign in to GhorerRanna and automate your everyday home-cooked meals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) navigate({ to: "/" });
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
    </div>
  );
}
