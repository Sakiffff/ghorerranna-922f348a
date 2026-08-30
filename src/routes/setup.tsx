import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { BrandedLoader } from "@/components/branded-loader";
import { subscriptionPrice, formatBDT, MEAL_PRICING } from "@/lib/meal-pricing";
import { ArrowLeft, Check, Minus, Plus, Sparkles } from "lucide-react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "Set up your meals — GhorerRanna" },
      { name: "description", content: "Answer a few quick questions and we'll automate your everyday meals." },
      { property: "og:title", content: "Set up your daily meals — GhorerRanna" },
      { property: "og:description", content: "Six quick questions. Then your meals are handled." },
    ],
  }),
  component: SetupPage,
});

const AVOID_OPTIONS = [
  "Too much sugar",
  "Sugary drinks",
  "Sweets",
  "Very sweet desserts",
  "Excessively oily food",
  "Very spicy food",
  "Certain vegetables",
  "Certain meats",
  "Certain fish",
];

const BRAND = "#F09602";
const TOTAL_STEPS = 6;

function SetupPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [saving, setSaving] = useState(false);

  const [adults, setAdults] = useState(1);
  const [bigKids, setBigKids] = useState(0);
  const [littleKids, setLittleKids] = useState(0);
  const [plates, setPlates] = useState<number | null>(null);
  const [days, setDays] = useState<number | null>(null);
  const [diet, setDiet] = useState<string | null>(null);
  const [avoid, setAvoid] = useState<string[]>([]);
  const [otherOn, setOtherOn] = useState(false);
  const [otherText, setOtherText] = useState("");
  const [times, setTimes] = useState({ breakfast: "08:00", lunch: "13:00", dinner: "20:00" });

  const people = adults + bigKids + littleKids;
  const plateOptions = useMemo(() => [Math.max(1, people), Math.max(1, people) + 1], [people]);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (plates !== null && !plateOptions.includes(plates)) setPlates(null);
  }, [plateOptions, plates]);

  if (loading || !user) return <BrandedLoader label="Getting your setup ready…" />;

  const go = (next: number) => {
    setDir(next > step ? "fwd" : "back");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const canContinue =
    step === 0 ? people > 0
    : step === 1 ? plates !== null
    : step === 2 ? days !== null
    : step === 3 ? diet !== null
    : step === 4 ? true
    : true;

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
        plates_per_day: plates ?? people,
        duration_days: days ?? 30,
        diet: diet ?? "regular",
        avoid,
        avoid_other: otherOn && otherText.trim() ? otherText.trim() : null,
        breakfast_time: times.breakfast,
        lunch_time: times.lunch,
        dinner_time: times.dinner,
        price_total: subscriptionPrice(plates ?? people, days ?? 30),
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
    <div className="min-h-screen bg-white pb-32">
      <header className="sticky top-0 z-20 bg-white/95 px-5 pt-5 pb-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          {step > 0 ? (
            <button
              onClick={() => go(step - 1)}
              aria-label="Back"
              className="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 text-neutral-600"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <img src={logo} alt="GhorerRanna" className="h-9 w-9 rounded-xl object-contain" />
          )}
          <div className="flex-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%`, backgroundColor: BRAND }}
              />
            </div>
          </div>
          <span className="w-10 text-right text-[12px] font-semibold tabular-nums text-neutral-400">
            {step + 1}/{TOTAL_STEPS}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-6 pt-6">
        <div key={step} className={dir === "fwd" ? "step-in-right" : "step-in-left"}>
          {step === 0 && (
            <Question title="Who are we feeding?" sub="Add everyone who will be eating at home.">
              <div className="space-y-3">
                <Counter label="Adults" value={adults} min={0} onChange={setAdults} />
                <Counter label="Big Kids" value={bigKids} min={0} onChange={setBigKids} />
                <Counter label="Little Kids" value={littleKids} min={0} onChange={setLittleKids} />
              </div>
              <p className="mt-5 text-center text-[14px] font-semibold text-neutral-500">
                Total: <span style={{ color: BRAND }}>{people} {people === 1 ? "person" : "people"}</span>
              </p>
            </Question>
          )}

          {step === 1 && (
            <Question title="How many plates do you want each day?" sub={`For a household of ${people}.`}>
              <div className="space-y-3">
                {plateOptions.map((p, i) => (
                  <Choice
                    key={p}
                    selected={plates === p}
                    onClick={() => setPlates(p)}
                    title={`${p} Plates / Day`}
                    desc={i === 0 ? "Exactly enough for everyone." : "One extra plate in case someone wants more."}
                    badge={i === 1 ? "Recommended" : undefined}
                    right={`${formatBDT(subscriptionPrice(p, 30))} / month`}
                  />
                ))}
              </div>
            </Question>
          )}

          {step === 2 && (
            <Question title="How long should we keep your meals coming?" sub="You can renew or change this anytime.">
              <div className="space-y-3">
                {MEAL_PRICING.durations.map((d) => (
                  <Choice
                    key={d.days}
                    selected={days === d.days}
                    onClick={() => setDays(d.days)}
                    title={d.label}
                    desc={`${plates ?? people} plates every day`}
                    right={formatBDT(subscriptionPrice(plates ?? people, d.days))}
                  />
                ))}
              </div>
            </Question>
          )}

          {step === 3 && (
            <Question title="What best describes your household diet?" sub="More options are on the way.">
              <div className="space-y-3">
                <Choice
                  selected={diet === "regular"}
                  onClick={() => setDiet("regular")}
                  title="Regular"
                  desc="Everyday homemade Bangladeshi meals."
                  right="Available now"
                />
                <Choice disabled title="Healthy" desc="Lighter, balanced meals." right="Coming soon" />
                <Choice disabled title="No Sugar" desc="Sugar-free meal planning." right="Coming soon" />
              </div>

              {diet === "regular" && (
                <div className="mt-6 space-y-3 step-in-right">
                  <PreviewCard
                    label="Breakfast"
                    items="Omelette · Porota · Vegetable bhaji · Aloo bhaji · Different bhajis · Egg dishes · Dal"
                  />
                  <PreviewCard
                    label="Lunch & Dinner"
                    items="Rice · Fried fish · Bhuna fish · Local fish · Chicken · Beef · Shak · Cabbage bhaji · Dherosh bhaji · Seasonal vegetables"
                  />
                  <p className="text-[11px] leading-relaxed text-neutral-400">
                    This is not a fixed menu — the exact meal changes depending on your home chef. Our chefs
                    prepare everyday homemade meals within these guidelines. Meals may vary, but unusual or
                    inappropriate substitutions are not allowed. For example, a chef sending biscuits instead of
                    lunch would be reported.
                  </p>
                </div>
              )}
            </Question>
          )}

          {step === 4 && (
            <Question
              title="Anything we should make sure to avoid?"
              sub="Tell us about foods or dietary concerns your household wants to avoid. Your home chef will use this when preparing your meals."
            >
              <div className="grid grid-cols-1 gap-2.5">
                {AVOID_OPTIONS.map((o) => {
                  const on = avoid.includes(o);
                  return (
                    <button
                      key={o}
                      onClick={() => setAvoid((a) => (on ? a.filter((x) => x !== o) : [...a, o]))}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-[14px] font-semibold transition-colors ${
                        on ? "border-[#F09602] bg-[#F09602]/[0.07] text-neutral-900" : "border-neutral-200 text-neutral-700"
                      }`}
                    >
                      {o}
                      {on && <Check className="h-4 w-4" style={{ color: BRAND }} />}
                    </button>
                  );
                })}
                <button
                  onClick={() => setOtherOn((v) => !v)}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-[14px] font-semibold transition-colors ${
                    otherOn ? "border-[#F09602] bg-[#F09602]/[0.07] text-neutral-900" : "border-neutral-200 text-neutral-700"
                  }`}
                >
                  Other
                  {otherOn && <Check className="h-4 w-4" style={{ color: BRAND }} />}
                </button>
                {otherOn && (
                  <Input
                    autoFocus
                    value={otherText}
                    onChange={(e) => setOtherText(e.target.value)}
                    placeholder="Tell us what we should avoid…"
                    className="h-12 rounded-2xl border-neutral-200 text-[14px]"
                  />
                )}
              </div>
            </Question>
          )}

          {step === 5 && (
            <Question title="When would you like your deliveries?" sub="Pick a time for each meal.">
              <div className="space-y-3">
                {([
                  ["Breakfast", "breakfast"],
                  ["Lunch", "lunch"],
                  ["Dinner", "dinner"],
                ] as const).map(([label, key]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-2xl border border-neutral-200 px-4 py-3"
                  >
                    <span className="text-[14px] font-semibold text-neutral-800">{label}</span>
                    <input
                      type="time"
                      value={times[key]}
                      onChange={(e) => setTimes((t) => ({ ...t, [key]: e.target.value }))}
                      className="rounded-xl border border-neutral-200 px-3 py-2 text-[14px] tabular-nums text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#F09602]/40"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl bg-[#F09602]/[0.07] p-4">
                <div className="flex items-center gap-2 text-[13px] font-bold text-neutral-800">
                  <Sparkles className="h-4 w-4" style={{ color: BRAND }} /> Your plan
                </div>
                <p className="mt-1.5 text-[13px] text-neutral-600">
                  {people} {people === 1 ? "person" : "people"} · {plates ?? people} plates/day ·{" "}
                  {days === 15 ? "15 days" : "1 month"}
                </p>
                <p className="mt-1 text-[18px] font-bold text-neutral-900">
                  {formatBDT(subscriptionPrice(plates ?? people, days ?? 30))}
                </p>
              </div>
            </Question>
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-neutral-100 bg-white/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-md">
          <Button
            disabled={!canContinue || saving}
            onClick={() => (step === TOTAL_STEPS - 1 ? finish() : go(step + 1))}
            className="h-14 w-full rounded-2xl bg-[#F09602] text-[16px] font-bold text-white hover:bg-[#d98701] disabled:opacity-40"
          >
            {step === TOTAL_STEPS - 1 ? (saving ? "Setting up…" : "Finish Setup") : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Question({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section>
      <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-neutral-900">{title}</h1>
      {sub && <p className="mt-2 text-[13.5px] leading-relaxed text-neutral-500">{sub}</p>}
      <div className="mt-6">{children}</div>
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
    <div className="flex items-center justify-between rounded-2xl border border-neutral-200 px-4 py-3.5">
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
}: {
  title: string;
  desc?: string;
  right?: string;
  badge?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative w-full rounded-2xl border px-4 py-4 text-left transition-all ${
        selected
          ? "border-[#F09602] bg-[#F09602]/[0.07] shadow-[0_8px_20px_-16px_rgba(240,150,2,0.9)]"
          : "border-neutral-200 bg-white"
      } ${disabled ? "opacity-45" : ""}`}
    >
      {badge && (
        <span
          className="absolute -top-2 right-4 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
          style={{ backgroundColor: BRAND }}
        >
          {badge}
        </span>
      )}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[16px] font-bold text-neutral-900">{title}</p>
          {desc && <p className="mt-0.5 text-[12.5px] leading-snug text-neutral-500">{desc}</p>}
        </div>
        {right && <span className="shrink-0 text-[12.5px] font-semibold text-neutral-500">{right}</span>}
      </div>
    </button>
  );
}

function PreviewCard({ label, items }: { label: string; items: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 p-4">
      <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: BRAND }}>
        {label}
      </p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-600">{items}</p>
    </div>
  );
}
