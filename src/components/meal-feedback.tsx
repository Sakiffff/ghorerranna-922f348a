import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Meal = "breakfast" | "lunch" | "dinner";
const MEALS: Meal[] = ["breakfast", "lunch", "dinner"];

const BAD_REASONS: { value: string; label: string }[] = [
  { value: "disliked_food", label: "I didn't like this type of food — don't send it again" },
  { value: "not_received", label: "I didn't receive my food!" },
  { value: "late", label: "It arrived too late" },
  { value: "quality", label: "Quality wasn't good" },
];

function minutesOf(t: string | null | undefined): number | null {
  if (!t) return null;
  const [h, m] = t.split(":").map((x) => parseInt(x, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function todayYMD() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function MealFeedback({
  signupId,
  times,
}: {
  signupId: string;
  times: { breakfast_time: string | null; lunch_time: string | null; dinner_time: string | null };
}) {
  const [done, setDone] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState<Meal | null>(null);
  const [expandBad, setExpandBad] = useState<Meal | null>(null);
  const [saving, setSaving] = useState(false);
  const ymd = todayYMD();

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("meal_feedback")
        .select("meal, rating")
        .eq("service_date", ymd);
      if (!alive) return;
      const map: Record<string, string> = {};
      for (const r of (data ?? []) as { meal: string; rating: string }[]) map[r.meal] = r.rating;
      setDone(map);
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, [ymd]);

  const dueMeals = useMemo(() => {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    return MEALS.filter((m) => {
      const at = minutesOf(times[`${m}_time` as const]);
      return at != null && nowMin >= at;
    });
  }, [times]);

  const pending = dueMeals.filter((m) => !done[m]);

  useEffect(() => {
    if (!active && pending.length > 0) setActive(pending[pending.length - 1]!);
    if (active && done[active]) setActive(null);
  }, [pending.length, active, done]);

  if (!loaded || pending.length === 0 || !active) return null;

  const missed = pending.filter((m) => m !== active);

  const save = async (rating: "good" | "bad", reason?: string) => {
    setSaving(true);
    const { data: sess } = await supabase.auth.getUser();
    const uid = sess.user?.id;
    if (!uid) {
      setSaving(false);
      return;
    }
    const { error } = await supabase.from("meal_feedback").upsert(
      { user_id: uid, signup_id: signupId, meal: active, service_date: ymd, rating, reason: reason ?? null },
      { onConflict: "user_id,meal,service_date" },
    );
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setDone((d) => ({ ...d, [active]: rating }));
    setExpandBad(null);
    setActive(null);
    toast.success(rating === "good" ? "Noted — we'll keep it coming." : "Thanks — we'll fix this.");
  };

  return (
    <div className="mt-6 w-full text-left">
      {missed.length > 0 && (
        <div className="mb-2 rounded-[8px] border border-line bg-surface-muted px-3 py-2 text-[12px] leading-[1.5] text-ink-muted">
          After you tell us about {active}, let us know about your {missed.join(" and ")} too — it helps us
          send you better meals.
        </div>
      )}

      <div className="rounded-[10px] border border-line bg-white p-4">
        <p className="text-[14.5px] font-semibold capitalize text-ink">How was {active}?</p>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-ink-muted">
          Your answer shapes what your chef sends tomorrow.
        </p>

        {expandBad === active ? (
          <div className="mt-3 space-y-1.5">
            {BAD_REASONS.map((r) => (
              <button
                key={r.value}
                type="button"
                disabled={saving}
                onClick={() => save("bad", r.value)}
                className="w-full rounded-[8px] border border-line px-3 py-2 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
              >
                {r.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setExpandBad(null)}
              className="px-1 pt-1 text-[12px] text-ink-subtle transition-colors duration-150 hover:text-ink"
            >
              Back
            </button>
          </div>
        ) : (
          <div className="mt-3 flex gap-2">
            <Button
              disabled={saving}
              onClick={() => save("good")}
              className="h-10 flex-1 rounded-[8px] bg-brand text-[13.5px] font-medium text-white shadow-sm transition-colors duration-150 hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Good — send similar
            </Button>
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => setExpandBad(active)}
              className="h-10 flex-1 rounded-[8px] border-line text-[13.5px] font-medium text-ink transition-colors duration-150 hover:bg-surface-muted"
            >
              Not good
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
