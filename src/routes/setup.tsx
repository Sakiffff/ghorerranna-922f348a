import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { BrandedLoader } from "@/components/branded-loader";
import { subscriptionPrice, formatBDT, MEAL_PRICING } from "@/lib/meal-pricing";
import { ensurePushSubscriptionSaved, iosNeedsInstalledAppForPush, pushSupported } from "@/lib/push-client";
import { ArrowLeft, Bell, BellRing, Check, Info, Minus, Plus, Sparkles } from "lucide-react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "Set up your meals — GhorerRanna" },
      { name: "description", content: "Answer a few quick questions and we'll automate your everyday meals." },
      { property: "og:title", content: "Set up your daily meals — GhorerRanna" },
      { property: "og:description", content: "Five quick questions. Then your meals are handled." },
    ],
  }),
  component: SetupPage,
});

const AVOID_OPTIONS = [
  "Too much sugar",
  "Sugary drinks",
  "Sweets",
  "Excessively oily food",
  "Very spicy food",
  "Certain vegetables",
  "Certain meats",
  "Certain fish",
];

const BRAND = "#F09602";
const TOTAL_STEPS = 5;

function SetupPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [saving, setSaving] = useState(false);

  const [adults, setAdults] = useState(1);
  const [bigKids, setBigKids] = useState(0);
  const [littleKids, setLittleKids] = useState(0);
  const [days, setDays] = useState<number | null>(null);
  const [diet, setDiet] = useState<string | null>(null);
  const [avoid, setAvoid] = useState<string[]>([]);
  const [otherOn, setOtherOn] = useState(false);
  const [otherText, setOtherText] = useState("");
  const [times, setTimes] = useState({ breakfast: "08:00", lunch: "13:00", dinner: "20:00" });
  const [notifState, setNotifState] = useState<"idle" | "busy" | "on" | "blocked">("idle");

  const people = adults + bigKids + littleKids;
  const plates = Math.max(1, people);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("Notification" in window && Notification.permission === "granted") setNotifState("on");
  }, []);

  if (loading || !user) return <BrandedLoader label="Getting your setup ready…" />;

  const go = (next: number) => {
    setDir(next > step ? "fwd" : "back");
    setStep(next);
  };

  const canContinue =
    step === 0 ? people > 0
    : step === 1 ? days !== null
    : step === 2 ? diet !== null
    : true;

  const allowNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (iosNeedsInstalledAppForPush() || !pushSupported()) {
      toast("Install the app first to get phone notifications.");
      return;
    }
    const permPromise =
      Notification.permission === "default" ? Notification.requestPermission() : Notification.permission;
    setNotifState("busy");
    try {
      const perm = await permPromise;
      if (perm !== "granted") {
        setNotifState(perm === "denied" ? "blocked" : "idle");
        return;
      }
      await ensurePushSubscriptionSaved();
      setNotifState("on");
      try {
        window.dispatchEvent(new Event("gr:notifications-enabled"));
      } catch {
        /* ignore */
      }
    } catch {
      setNotifState("idle");
    }
  };

  const finish = async () => {
    setSaving(true);
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, phone")
        .eq("id", user.id)
        .maybeSingle();

      const { error } = await supabase.from("meal_signups").insert({
        user_id: user.id,
        contact_name: profile?.display_name ?? user.email ?? null,
        contact_phone: profile?.phone ?? null,
        adults,
        big_kids: bigKids,
        little_kids: littleKids,
        plates_per_day: plates,
        duration_days: days ?? 30,
        diet: diet ?? "regular",
        avoid,
        avoid_other: otherOn && otherText.trim() ? otherText.trim() : null,
        breakfast_time: times.breakfast,
        lunch_time: times.lunch,
        dinner_time: times.dinner,
        price_total: subscriptionPrice(plates, days ?? 30),
      });
      if (error) throw new Error(error.message);
      navigate({ to: "/plan", replace: true });
    } catch (e: any) {
      toast.error(e?.message || "Could not save your setup");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white">
      <header className="shrink-0 px-5 pt-4 pb-2">
        <div className="mx-auto flex max-w-md items-center gap-2.5">
          <img src={logo} alt="GhorerRanna" className="h-8 w-8 shrink-0 rounded-lg object-contain" />
          {step > 0 && (
            <button
              onClick={() => go(step - 1)}
              aria-label="Back"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-neutral-200 text-neutral-600"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%`, backgroundColor: BRAND }}
            />
          </div>
          <span className="w-8 text-right text-[12px] font-semibold tabular-nums text-neutral-400">
            {step + 1}/{TOTAL_STEPS}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-3">
        <div key={step} className={dir === "fwd" ? "step-in-right" : "step-in-left"}>
          {step === 0 && (
            <Question title="Who are we feeding?" sub="Add everyone who will be eating at home.">
              <div className="space-y-2.5">
                <Counter label="Adults" value={adults} min={0} onChange={setAdults} />
                <Counter label="Big Kids" value={bigKids} min={0} onChange={setBigKids} />
                <Counter label="Little Kids" value={littleKids} min={0} onChange={setLittleKids} />
              </div>
              <p className="mt-4 text-center text-[14px] font-semibold text-neutral-500">
                Total: <span style={{ color: BRAND }}>{people} {people === 1 ? "person" : "people"}</span>
              </p>
            </Question>
          )}

          {step === 1 && (
            <Question
              title="How long should we keep your meals coming?"
              sub={`3 meals a day for ${people} ${people === 1 ? "person" : "people"}. Renew or change anytime.`}
            >
              <div className="space-y-2.5">
                {MEAL_PRICING.durations.map((d) => (
                  <Choice
                    key={d.days}
                    selected={days === d.days}
                    onClick={() => setDays(d.days)}
                    title={d.label}
                    desc={`${plates} ${plates === 1 ? "plate" : "plates"} every day`}
                    right={formatBDT(subscriptionPrice(plates, d.days))}
                  />
                ))}
              </div>
            </Question>
          )}

          {step === 2 && (
            <Question title="What best describes your household diet?" sub="More options are on the way.">
              <div className="space-y-2.5">
                <Choice
                  selected={diet === "regular"}
                  onClick={() => setDiet("regular")}
                  title="Regular"
                  desc="Everyday homemade Bangladeshi meals."
                  right="Available now"
                  info={<DietInfo />}
                />
                <Choice disabled title="Healthy" desc="Lighter, balanced meals." right="Coming soon" />
                <Choice disabled title="No Sugar" desc="Sugar-free meal planning." right="Coming soon" />
              </div>
            </Question>
          )}

          {step === 3 && (
            <Question title="Anything we should avoid?" sub="Your home chef will follow this when cooking.">
              <div className="grid grid-cols-2 gap-2">
                {[...AVOID_OPTIONS].map((o) => {
                  const on = avoid.includes(o);
                  return (
                    <button
                      key={o}
                      onClick={() => setAvoid((a) => (on ? a.filter((x) => x !== o) : [...a, o]))}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-left text-[12.5px] font-semibold leading-snug transition-colors ${
                        on ? "border-[#F09602] bg-[#F09602]/[0.07] text-neutral-900" : "border-neutral-200 text-neutral-700"
                      }`}
                    >
                      <span className="min-w-0">{o}</span>
                      {on && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: BRAND }} />}
                    </button>
                  );
                })}
                <button
                  onClick={() => setOtherOn((v) => !v)}
                  className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-left text-[12.5px] font-semibold transition-colors ${
                    otherOn ? "border-[#F09602] bg-[#F09602]/[0.07] text-neutral-900" : "border-neutral-200 text-neutral-700"
                  }`}
                >
                  Other
                  {otherOn && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: BRAND }} />}
                </button>
              </div>
              {otherOn && (
                <Input
                  autoFocus
                  value={otherText}
                  onChange={(e) => setOtherText(e.target.value)}
                  placeholder="Tell us what we should avoid…"
                  className="mt-2 h-11 rounded-xl border-neutral-200 text-[13.5px]"
                />
              )}
            </Question>
          )}

          {step === 4 && (
            <Question title="When would you like your deliveries?" sub="Pick a time for each meal.">
              <div className="space-y-2">
                {([
                  ["Breakfast", "breakfast"],
                  ["Lunch", "lunch"],
                  ["Dinner", "dinner"],
                ] as const).map(([label, key]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-neutral-200 px-4 py-2.5"
                  >
                    <span className="text-[14px] font-semibold text-neutral-800">{label}</span>
                    <input
                      type="time"
                      value={times[key]}
                      onChange={(e) => setTimes((t) => ({ ...t, [key]: e.target.value }))}
                      className="rounded-lg border border-neutral-200 px-3 py-1.5 text-[13.5px] tabular-nums text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#F09602]/40"
                    />
                  </div>
                ))}
              </div>

              <button
                onClick={notifState === "on" ? undefined : allowNotifications}
                disabled={notifState === "busy" || notifState === "on"}
                className={`mt-3 flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
                  notifState === "on" ? "border-[#F09602] bg-[#F09602]/[0.07]" : "border-neutral-200"
                }`}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F09602]/10">
                  {notifState === "on" ? (
                    <BellRing className="h-4 w-4" style={{ color: BRAND }} />
                  ) : (
                    <Bell className="h-4 w-4" style={{ color: BRAND }} />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-bold text-neutral-900">
                    {notifState === "on" ? "Notifications on" : "Allow notifications"}
                  </span>
                  <span className="block text-[11.5px] leading-snug text-neutral-500">
                    {notifState === "blocked"
                      ? "Blocked — enable them in your browser settings."
                      : notifState === "on"
                      ? "We'll ping you the moment you're connected."
                      : "Know when you're connected with a local home chef."}
                  </span>
                </span>
              </button>

              <div className="mt-3 rounded-2xl bg-[#F09602]/[0.07] px-4 py-3">
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-neutral-800">
                  <Sparkles className="h-4 w-4" style={{ color: BRAND }} /> Your plan
                </div>
                <p className="mt-1 text-[12.5px] text-neutral-600">
                  {people} {people === 1 ? "person" : "people"} · 3 meals/day ·{" "}
                  {days === 15 ? "15 days" : "1 month"}
                </p>
                <p className="mt-0.5 text-[17px] font-bold text-neutral-900">
                  {formatBDT(subscriptionPrice(plates, days ?? 30))}
                </p>
              </div>
            </Question>
          )}
        </div>
      </main>

      <div className="shrink-0 border-t border-neutral-100 bg-white px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto max-w-md">
          <Button
            disabled={!canContinue || saving}
            onClick={() => (step === TOTAL_STEPS - 1 ? finish() : go(step + 1))}
            className="h-13 w-full rounded-2xl bg-[#F09602] py-4 text-[16px] font-bold text-white hover:bg-[#d98701] disabled:opacity-40"
          >
            {step === TOTAL_STEPS - 1 ? (saving ? "Setting up…" : "Finish Setup") : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function DietInfo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <span
          role="button"
          aria-label="What's included in the Regular diet"
          onClick={(e) => e.stopPropagation()}
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#F09602]/40 bg-white"
        >
          <Info className="h-3.5 w-3.5" style={{ color: BRAND }} />
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[270px] rounded-2xl border-neutral-200 p-4 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: BRAND }}>
          Breakfast
        </p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-neutral-600">
          Porota, omelette, egg dishes, dal, aloo &amp; veg bhaji.
        </p>
        <p className="mt-2.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: BRAND }}>
          Lunch &amp; Dinner
        </p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-neutral-600">
          Rice with fish, chicken or beef, plus shak, bhaji or seasonal veg.
        </p>
        <p className="mt-2.5 text-[11px] leading-snug text-neutral-400">
          Not a fixed menu — meals vary by chef, but must stay everyday homemade food.
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Question({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section>
      <h1 className="font-display text-[24px] font-bold leading-tight tracking-tight text-neutral-900">{title}</h1>
      {sub && <p className="mt-1.5 text-[13px] leading-snug text-neutral-500">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Counter({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-neutral-200 px-4 py-3">
      <span className="text-[15px] font-semibold text-neutral-800">{label}</span>
      <div className="flex items-center gap-4">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Decrease ${label}`}
          className="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 text-neutral-600 disabled:opacity-30"
          disabled={value <= min}
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-5 text-center text-[16px] font-bold tabular-nums text-neutral-900">{value}</span>
        <button
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label}`}
          className="grid h-9 w-9 place-items-center rounded-full text-white"
          style={{ backgroundColor: BRAND }}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Choice({
  title,
  desc,
  right,
  badge,
  selected,
  disabled,
  onClick,
  info,
}: {
  title: string;
  desc?: string;
  right?: string;
  badge?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  info?: React.ReactNode;
}) {
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={disabled ? undefined : onClick}
      onKeyDown={(e) => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) onClick?.();
      }}
      className={`relative w-full cursor-pointer rounded-2xl border px-4 py-3.5 text-left transition-all ${
        selected
          ? "border-[#F09602] bg-[#F09602]/[0.07] shadow-[0_8px_20px_-16px_rgba(240,150,2,0.9)]"
          : "border-neutral-200 bg-white"
      } ${disabled ? "pointer-events-none opacity-45" : ""}`}
    >
      {badge && (
        <span
          className="absolute -top-2 right-4 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
          style={{ backgroundColor: BRAND }}
        >
          {badge}
        </span>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[16px] font-bold text-neutral-900">{title}</p>
            {info}
          </div>
          {desc && <p className="mt-0.5 text-[12.5px] leading-snug text-neutral-500">{desc}</p>}
        </div>
        {right && <span className="shrink-0 text-[12.5px] font-semibold text-neutral-500">{right}</span>}
      </div>
    </div>
  );
}
