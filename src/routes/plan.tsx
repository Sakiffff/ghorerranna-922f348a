import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandedLoader } from "@/components/branded-loader";
import { SuccessCheck } from "@/components/success-check";
import { InstallAppButton } from "@/components/install-app-button";
import { MealFeedback } from "@/components/meal-feedback";
import { toast } from "sonner";
import { Facebook, Instagram } from "lucide-react";
import mascot from "@/assets/chef-mascot-thumbsup.png.asset.json";
import logo from "@/assets/logo.png";

const SOCIALS = {
  facebook: "https://www.facebook.com/profile.php?id=61588968040424",
  instagram: "https://www.instagram.com/ghorerranna_app/",
};

const WHATSAPP_CHANNEL = "https://whatsapp.com/channel/0029VbDd7gq0AgW21Qebn60b";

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
  contact_name?: string | null;
  is_live?: boolean;
  live_chef_name?: string | null;
};

function userName(
  user: { user_metadata?: { name?: string | null } | null; email?: string | null } | null,
  contactName?: string | null,
): string {
  const firstOf = (v?: string | null) => {
    const t = typeof v === "string" ? v.trim() : "";
    return t ? t.split(/\s+/)[0]! : "";
  };
  return firstOf(contactName) || firstOf(user?.user_metadata?.name) || firstOf(user?.email?.split("@")[0]) || "You";
}

function PlanStatusPage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [signup, setSignup] = useState<Signup | null>(null);
  const [busy, setBusy] = useState(true);
  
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
      const { data } = await supabase
        .from("meal_signups")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (!alive) return;
      const row = (data?.[0] as (Signup & { cancel_requested_at?: string | null }) | undefined) ?? null;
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

  const live = Boolean(signup.is_live) && !cancelled;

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
    <div className="flex min-h-[100dvh] flex-col bg-white px-6 font-ui">
      <header className="flex items-center gap-2 py-5">
        <img src={logo} alt="" className="h-6 w-6 rounded-[6px] object-contain" />
        <span className="text-[13px] font-semibold text-ink">GhorerRanna</span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center">
        <div className="w-full max-w-xs text-center">
          <img src={mascot.url} alt="" className="mx-auto h-36 w-36 object-contain" loading="eager" />

          <h1 className="mt-3 text-[20px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
            {cancelled
              ? `${userName(user, signup.contact_name)}, your plan is cancelled.`
              : live
                ? `${userName(user, signup.contact_name)}, you're connected with a local home chef.`
                : `${userName(user, signup.contact_name)}, you're on our waitlist.`}
          </h1>
          <p className="mt-2 text-[13px] leading-[1.5] text-ink-muted">
            {cancelled
              ? "Set your meals up again whenever you're ready."
              : live
                ? signup.live_chef_name
                  ? `${signup.live_chef_name} is cooking your daily meals.`
                  : "Your home chef is cooking your daily meals."
                : "We're matching you with a local home chef."}
          </p>

          {live && (
            <MealFeedback
              signupId={signup.id}
              times={{
                breakfast_time: signup.breakfast_time,
                lunch_time: signup.lunch_time,
                dinner_time: signup.dinner_time,
              }}
            />
          )}

          <Link to="/chefs" className="mt-8 block">
            <Button className="h-11 w-full rounded-[8px] bg-brand text-[14px] font-medium text-white shadow-sm transition-colors duration-150 hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
              Browse chefs
            </Button>
          </Link>
          <Link to="/setup" search={{ edit: true }} className="mt-3 block">
            <span className="inline-block py-1 text-[13px] text-ink-subtle underline-offset-2 transition-colors duration-150 hover:text-ink hover:underline focus-visible:rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              Edit your plan
            </span>
          </Link>
        </div>
      </main>

      <footer className="flex flex-col items-center gap-3 py-6">
        <div className="flex items-center gap-4 text-[12px] text-ink-subtle">
          <InstallAppButton variant="text" alwaysShow />
          {!cancelled && (
            <button
              type="button"
              onClick={cancelPlan}
              disabled={cancelling}
              className="transition-colors duration-150 hover:text-destructive focus-visible:rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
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
            className="transition-colors duration-150 hover:text-ink focus-visible:rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Sign out
          </button>
        </div>
        <div className="flex items-center gap-4">
          <a
            href={SOCIALS.facebook}
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook"
            className="text-ink-subtle transition-colors duration-150 hover:text-brand"
          >
            <Facebook size={16} strokeWidth={1.8} />
          </a>
          <a
            href={SOCIALS.instagram}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="text-ink-subtle transition-colors duration-150 hover:text-brand"
          >
            <Instagram size={16} strokeWidth={1.8} />
          </a>
        </div>
      </footer>
    </div>
  );
}

