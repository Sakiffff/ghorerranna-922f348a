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

          {!live && !cancelled && (
            <a
              href={WHATSAPP_CHANNEL}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-[8px] border border-line bg-white px-4 py-2.5 text-[13px] font-medium text-ink shadow-sm transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0"
                fill="#25D366"
                aria-hidden="true"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421-9.763A9.812 9.812 0 0 0 12 2.05c-5.466 0-9.91 4.444-9.91 9.91 0 2.162.693 4.17 1.874 5.799l-1.22 4.457 4.56-1.196A9.88 9.88 0 0 0 12 21.87c5.466 0 9.91-4.444 9.91-9.91 0-5.466-4.444-9.91-9.91-9.91z" />
              </svg>
              Join our Channel to be updated with our progress
            </a>
          )}

          {live && (
            <>
              <MealFeedback
                signupId={signup.id}
                times={{
                  breakfast_time: signup.breakfast_time,
                  lunch_time: signup.lunch_time,
                  dinner_time: signup.dinner_time,
                }}
              />
              <div className="mt-5 flex items-center justify-center gap-3">
                <a
                  href={SOCIALS.facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink-subtle shadow-sm transition-colors duration-150 hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  <Facebook size={18} strokeWidth={1.8} />
                </a>
                <a
                  href={SOCIALS.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink-subtle shadow-sm transition-colors duration-150 hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  <Instagram size={18} strokeWidth={1.8} />
                </a>
              </div>
            </>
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

