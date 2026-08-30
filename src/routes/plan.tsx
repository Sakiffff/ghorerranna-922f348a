import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandedLoader } from "@/components/branded-loader";
import { SuccessCheck } from "@/components/success-check";
import { InstallAppButton } from "@/components/install-app-button";
import { toast } from "sonner";
import { Facebook, Instagram } from "lucide-react";
import mascot from "@/assets/chef-mascot-thumbsup.png.asset.json";
import logo from "@/assets/logo.png";

const SOCIALS = {
  facebook: "https://facebook.com/ghorerranna",
  instagram: "https://instagram.com/ghorerranna",
};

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
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [signup, setSignup] = useState<Signup | null>(null);
  const [busy, setBusy] = useState(true);
  const [chefCount, setChefCount] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [showSuccess, setShowSuccess] = useState(true);

  useEffect(() => {
    if (busy) return;
    const t = setTimeout(() => setShowSuccess(false), 1100);
    return () => clearTimeout(t);
  }, [busy]);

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
      const row = (data?.[0] as (Signup & { cancel_requested_at?: string | null }) | undefined) ?? null;
      setChefCount(count ?? null);
      setSignup(row);
      setCancelled(Boolean(row?.cancel_requested_at));
      setBusy(false);
      if (!row) navigate({ to: "/setup", replace: true });
    })();
    return () => {
      alive = false;
    };
  }, [user, navigate]);

  if (loading || busy || !signup) return <BrandedLoader label="" />;
  if (showSuccess) return <SuccessCheck />;

  const cancelPlan = async () => {
    if (typeof window !== "undefined" && !window.confirm("Cancel your meal plan? We'll stop matching you with a chef.")) return;
    setCancelling(true);
    const { error } = await supabase
      .from("meal_signups")
      .update({ cancel_requested_at: new Date().toISOString() })
      .eq("id", signup.id);
    setCancelling(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setCancelled(true);
    toast.success("Your plan is cancelled. We've let the team know.");
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-white px-6 py-8 font-ui">
      <main className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2">
          <img src={logo} alt="" className="h-7 w-7 rounded-[6px] object-contain" />
          <span className="text-[14px] font-semibold text-ink">GhorerRanna</span>
        </div>

        <img src={mascot.url} alt="" className="mx-auto mt-5 h-28 w-28 object-contain" loading="eager" />

        <div className="mt-3 text-center">
          <h1 className="text-[22px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
            {cancelled ? "Your plan is cancelled." : "You're on our waitlist."}
          </h1>
          <p className="mx-auto mt-2 max-w-[280px] text-[14px] leading-[1.55] text-ink-muted">
            {cancelled
              ? "You can set your meals up again whenever you're ready."
              : "We're still in beta. Connecting you with a local home chef takes a little time."}
          </p>
        </div>

        <div className="mt-7 space-y-2">
          <Link to="/setup" search={{ edit: true }} className="block">
            <Button
              variant="outline"
              className="h-11 w-full rounded-[8px] border-line bg-white text-[14px] font-medium text-ink transition-colors duration-150 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Edit your plan
            </Button>
          </Link>
          <Link to="/chefs" className="block">
            <Button
              variant="outline"
              className="h-11 w-full rounded-[8px] border-line bg-white text-[14px] font-medium text-ink transition-colors duration-150 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Browse {chefCount ?? ""} chefs
            </Button>
          </Link>
          <InstallAppButton variant="quiet" alwaysShow />
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-[13px]">
          {!cancelled && (
            <button
              type="button"
              onClick={cancelPlan}
              disabled={cancelling}
              className="text-ink-subtle transition-colors duration-150 hover:text-destructive focus-visible:rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50"
            >
              {cancelling ? "Cancelling…" : "Cancel plan"}
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate({ to: "/auth", replace: true });
            }}
            className="text-ink-subtle transition-colors duration-150 hover:text-ink focus-visible:rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            Sign out
          </button>
        </div>

        <div className="mt-8 flex items-center justify-center gap-3">
          <a
            href={SOCIALS.facebook}
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-subtle transition-colors duration-150 hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            <Facebook size={18} strokeWidth={1.8} />
          </a>
          <a
            href={SOCIALS.instagram}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-subtle transition-colors duration-150 hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            <Instagram size={18} strokeWidth={1.8} />
          </a>
        </div>
      </main>
    </div>
  );
}
