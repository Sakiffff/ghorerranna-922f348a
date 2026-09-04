import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { BrandedLoader } from "@/components/branded-loader";
import { subscriptionPrice, formatBDT, MEAL_PRICING, householdTier, TIER_LABELS } from "@/lib/meal-pricing";
import { ensurePushSubscriptionSaved, iosNeedsInstalledAppForPush, pushSupported } from "@/lib/push-client";
import { ArrowLeft, Bell, BellRing, Check, Info, Minus, Plus } from "lucide-react";
import logo from "@/assets/logo.png";
import { getAttribution } from "@/lib/attribution";

export const Route = createFileRoute("/setup")({
  validateSearch: (search: Record<string, unknown>): { edit?: boolean } =>
    search.edit === "1" || search.edit === 1 || search.edit === true ? { edit: true } : {},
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

const TOTAL_STEPS = 6;

function SetupPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { edit } = Route.useSearch();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [prefilling, setPrefilling] = useState(Boolean(edit));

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
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactAddress, setContactAddress] = useState("");

  const people = adults + bigKids + littleKids;
  const plates = Math.max(1, people);
  const tier = householdTier(people);
  const tierLabel = tier ? TIER_LABELS[tier] : null;

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!edit || !user) return;
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("meal_signups")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (!alive) return;
      const row = data?.[0] as any;
      if (row) {
        setEditId(row.id);
        setAdults(row.adults ?? 1);
        setBigKids(row.big_kids ?? 0);
        setLittleKids(row.little_kids ?? 0);
        setDays(row.duration_days ?? null);
        setDiet(row.diet ?? null);
        setAvoid(Array.isArray(row.avoid) ? row.avoid : []);
        setOtherOn(Boolean(row.avoid_other));
        setOtherText(row.avoid_other ?? "");
        setTimes({
          breakfast: row.breakfast_time?.slice(0, 5) ?? "08:00",
          lunch: row.lunch_time?.slice(0, 5) ?? "13:00",
          dinner: row.dinner_time?.slice(0, 5) ?? "20:00",
        });
        setContactName(row.contact_name ?? "");
        setContactPhone(row.contact_phone ?? "");
        setContactAddress(row.contact_address ?? "");
      }
      setPrefilling(false);
    })();
    return () => {
      alive = false;
    };
  }, [edit, user]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabase
      .from("profiles")
      .select("display_name, phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data) return;
        setContactName((v) => v || data.display_name || "");
        setContactPhone((v) => v || data.phone || "");
      });
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("Notification" in window && Notification.permission === "granted") setNotifState("on");
  }, []);

  if (loading || !user || prefilling) return <BrandedLoader label="Getting your setup ready…" />;

  const go = (next: number) => {
    setDir(next > step ? "fwd" : "back");
    setStep(next);
  };

  const canContinue =
    step === 0 ? people >= 1 && people <= MEAL_PRICING.maxPeople
    : step === 1 ? days !== null
    : step === 2 ? diet !== null
    : step === 5 ? contactName.trim().length > 1 && contactPhone.trim().length >= 6 && contactAddress.trim().length > 5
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

      const payload = {
        user_id: user.id,
        contact_name: contactName.trim() || profile?.display_name || user.email || null,
        contact_phone: contactPhone.trim() || profile?.phone || null,
        contact_address: contactAddress.trim() || null,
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
        cancel_requested_at: null,
      };

      const attr = getAttribution();
      const insertPayload = {
        ...payload,
        source_referrer: attr.referrer,
        source_utm: attr.utm,
        source_platform: attr.platform,
        source_user_agent: attr.userAgent,
      };

      const { error } = editId
        ? await supabase.from("meal_signups").update(payload).eq("id", editId)
        : await supabase.from("meal_signups").insert(insertPayload);
      if (error) throw new Error(error.message);
      navigate({ to: "/plan", replace: true });
    } catch (e: any) {
      toast.error(e?.message || "Could not save your setup");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white font-ui">
      <header className="shrink-0 border-b border-line px-6 py-3">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <img src={logo} alt="GhorerRanna" className="h-8 w-8 shrink-0 rounded-[6px] object-contain" />
          {step > 0 && (
            <button
              onClick={() => go(step - 1)}
              aria-label="Back"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border border-line text-ink-muted transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-brand transition-all duration-200"
              style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right text-[12px] font-medium tabular-nums text-ink-subtle">
            {step + 1}/{TOTAL_STEPS}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-6">
        <div key={step} className={dir === "fwd" ? "step-in-right" : "step-in-left"}>
          {step === 0 && (
            <Question title="Who are we feeding?" sub="Add everyone who will be eating at home.">
              <div className="space-y-2">
                <Counter label="Adults" value={adults} min={0} onChange={setAdults} />
                <Counter label="Big Kids" value={bigKids} min={0} onChange={setBigKids} />
                <Counter label="Little Kids" value={littleKids} min={0} onChange={setLittleKids} />
              </div>
              <p className="mt-4 text-[13.5px] text-ink-muted">
                Total:{" "}
                <span className="font-semibold text-ink">
                  {people} {people === 1 ? "person" : "people"}
                  {tierLabel && <span className="font-normal text-ink-muted"> ({tierLabel})</span>}
                </span>
              </p>
              {people > MEAL_PRICING.maxPeople && (
                <p className="mt-1.5 text-[13px] leading-[1.45] text-ink-muted">
                  We only support up to {MEAL_PRICING.maxPeople} people for now.
                </p>
              )}
            </Question>
          )}

          {step === 1 && (
            <Question
              title="Choose Plan"
              sub={`3 meals a day for ${people} ${people === 1 ? "person" : "people"}${tierLabel ? ` · ${tierLabel}` : ""}. Renew or change anytime.`}
            >
              <div className="space-y-2">
                {MEAL_PRICING.durations.map((d) => (
                  <Choice
                    key={d.days}
                    selected={days === d.days}
                    onClick={() => setDays(d.days)}
                    title={d.label}
                    desc="Includes breakfast, lunch, and dinner"
                    right={
                      <span className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="text-[13.5px] font-semibold tabular-nums text-ink">
                          {formatBDT(subscriptionPrice(plates, d.days))}
                        </span>
                        {d.days === 30 && tier && (
                          <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-medium text-brand">
                            {MEAL_PRICING.saveBadge[tier]}
                          </span>
                        )}
                      </span>
                    }
                  />
                ))}
              </div>
            </Question>
          )}

          {step === 2 && (
            <Question title="What best describes your household diet?" sub="More options are on the way.">
              <div className="space-y-2">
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
                      className={`flex items-center justify-between gap-1.5 rounded-[8px] border px-3 py-2.5 text-left text-[13px] leading-[1.35] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        on
                          ? "border-brand bg-brand-tint font-medium text-ink"
                          : "border-line text-ink-muted hover:bg-surface-muted"
                      }`}
                    >
                      <span className="min-w-0">{o}</span>
                      {on && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                    </button>
                  );
                })}
                <button
                  onClick={() => setOtherOn((v) => !v)}
                  className={`flex items-center justify-between gap-1.5 rounded-[8px] border px-3 py-2.5 text-left text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    otherOn
                      ? "border-brand bg-brand-tint font-medium text-ink"
                      : "border-line text-ink-muted hover:bg-surface-muted"
                  }`}
                >
                  Other
                  {otherOn && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
                </button>
              </div>
              {otherOn && (
                <Input
                  autoFocus
                  value={otherText}
                  onChange={(e) => setOtherText(e.target.value)}
                  placeholder="Tell us what we should avoid…"
                  className="mt-2 h-11 rounded-[8px] border-line text-[13.5px]"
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
                    className="flex items-center justify-between rounded-[8px] border border-line px-4 py-2.5"
                  >
                    <span className="text-[14px] text-ink">{label}</span>
                    <input
                      type="time"
                      value={times[key]}
                      onChange={(e) => setTimes((t) => ({ ...t, [key]: e.target.value }))}
                      className="rounded-[6px] border border-line px-2.5 py-1.5 text-[13.5px] tabular-nums text-ink transition-colors duration-150 focus:border-brand focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <button
                onClick={notifState === "on" ? undefined : allowNotifications}
                disabled={notifState === "busy" || notifState === "on"}
                className={`mt-4 flex w-full items-center gap-3 rounded-[8px] border px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  notifState === "on" ? "border-brand bg-brand-tint" : "border-line hover:bg-surface-muted"
                }`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] border border-line bg-white">
                  {notifState === "on" ? (
                    <BellRing className="h-4 w-4 text-brand" />
                  ) : (
                    <Bell className="h-4 w-4 text-ink-muted" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-medium text-ink">
                    {notifState === "on" ? "Notifications on" : "Allow notifications"}
                  </span>
                  <span className="block text-[12px] leading-[1.45] text-ink-muted">
                    {notifState === "blocked"
                      ? "Blocked — enable them in your browser settings."
                      : notifState === "on"
                      ? "We'll ping you the moment you're connected."
                      : "Know when you're connected with a local home chef."}
                  </span>
                </span>
              </button>

              <div className="mt-4 rounded-[8px] border border-line bg-surface-muted px-4 py-3">
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-subtle">Your plan</p>
                <p className="mt-1.5 text-[13px] text-ink-muted">
                  {people} {people === 1 ? "person" : "people"} · 3 meals/day ·{" "}
                  {days === 15 ? "15 days" : "1 month"}
                </p>
                <p className="mt-0.5 text-[16px] font-semibold text-ink">
                  {formatBDT(subscriptionPrice(plates, days ?? 30))}
                </p>
              </div>
            </Question>
          )}

          {step === 5 && (
            <Question title="Where should we deliver?" sub="We'll share this with your home chef only.">
              <div className="space-y-2.5">
                <Field label="Full name">
                  <Input
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value.slice(0, 100))}
                    placeholder="Your name"
                    autoComplete="name"
                    className="h-11 rounded-[8px] border-line text-[13.5px]"
                  />
                </Field>
                <Field label="Phone number">
                  <Input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value.slice(0, 20))}
                    placeholder="01XXXXXXXXX"
                    type="tel"
                    autoComplete="tel"
                    className="h-11 rounded-[8px] border-line text-[13.5px]"
                  />
                </Field>
                <Field label="Delivery address">
                  <Input
                    value={contactAddress}
                    onChange={(e) => setContactAddress(e.target.value.slice(0, 300))}
                    placeholder="House, road, area"
                    autoComplete="street-address"
                    className="h-11 rounded-[8px] border-line text-[13.5px]"
                  />
                </Field>
              </div>
            </Question>
          )}
        </div>
      </main>

      <div className="shrink-0 border-t border-line bg-white px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto max-w-md">
          <Button
            disabled={!canContinue || saving}
            onClick={() => (step === TOTAL_STEPS - 1 ? finish() : go(step + 1))}
            className="h-12 w-full rounded-[8px] bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-40"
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
          className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-line text-ink-subtle transition-colors duration-150 hover:text-ink"
        >
          <Info className="h-3.5 w-3.5" />
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[260px] rounded-[10px] border-line p-4 text-left font-ui shadow-md"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-subtle">Breakfast</p>
        <p className="mt-1 text-[13px] leading-[1.5] text-ink">
          Porota, omelette, egg dishes, dal, aloo &amp; veg bhaji.
        </p>
        <p className="mt-3 text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
          Lunch &amp; Dinner
        </p>
        <p className="mt-1 text-[13px] leading-[1.5] text-ink">
          Rice with fish, chicken or beef, plus shak, bhaji or seasonal veg.
        </p>
        <p className="mt-3 text-[11.5px] leading-[1.45] text-ink-subtle">
          Not a fixed menu — meals vary by chef, but must stay everyday homemade food.
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Question({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section>
      <h1 className="font-ui text-[21px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">{title}</h1>
      {sub && <p className="mt-2 text-[13.5px] leading-[1.5] text-ink-muted">{sub}</p>}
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
    <div className="flex items-center justify-between rounded-[8px] border border-line px-4 py-2.5">
      <span className="text-[14px] text-ink">{label}</span>
      <div className="flex items-center gap-3">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Decrease ${label}`}
          className="grid h-8 w-8 place-items-center rounded-[6px] border border-line text-ink-muted transition-colors duration-150 hover:bg-surface-muted disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          disabled={value <= min}
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-5 text-center text-[15px] font-semibold tabular-nums text-ink">{value}</span>
        <button
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label}`}
          className="grid h-8 w-8 place-items-center rounded-[6px] bg-brand text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
  selected,
  disabled,
  onClick,
  info,
}: {
  title: string;
  desc?: string;
  right?: React.ReactNode;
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
      className={`relative w-full cursor-pointer rounded-[8px] border px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        selected ? "border-brand bg-brand-tint" : "border-line bg-white hover:bg-surface-muted"
      } ${disabled ? "pointer-events-none opacity-50" : ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[14.5px] font-semibold text-ink">{title}</p>
            {info}
          </div>
          {desc && <p className="mt-0.5 text-[12.5px] leading-[1.45] text-ink-muted">{desc}</p>}
        </div>
        {right && <span className="shrink-0 text-[13px] text-ink-muted">{right}</span>}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12.5px] font-medium text-ink-muted">{label}</span>
      {children}
    </label>
  );
}
