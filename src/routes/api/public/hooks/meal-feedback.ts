import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendPushToUserIds } from "@/lib/push.functions";

type Meal = "breakfast" | "lunch" | "dinner";
const MEALS: Meal[] = ["breakfast", "lunch", "dinner"];
const TZ = "Asia/Dhaka";
const WINDOW = 10; // minutes

const LABEL: Record<Meal, string> = {
  breakfast: "breakfast",
  lunch: "lunch",
  dinner: "dinner",
};

export function isAuthorized(apiKey: string | null, secret?: string, anon?: string): boolean {
  return !!apiKey && ((!!secret && apiKey === secret) || (!!anon && apiKey === anon));
}

function zonedNow(now: Date): { minutes: number; ymd: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return {
    minutes: parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10),
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

function timeToMin(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.split(":").map((x) => parseInt(x, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export const Route = createFileRoute("/api/public/hooks/meal-feedback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = request.headers.get("apikey") ?? request.headers.get("x-api-key");
        if (!isAuthorized(apiKey, process.env.MEAL_REMINDER_SECRET, process.env.SUPABASE_PUBLISHABLE_KEY)) {
          return new Response("Unauthorized", { status: 401 });
        }

        const { data: rows, error } = await supabaseAdmin
          .from("meal_signups")
          .select("*")
          .eq("is_live", true)
          .is("cancel_requested_at", null);
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), { status: 500 });
        }

        const { minutes: nowMin, ymd } = zonedNow(new Date());
        let sent = 0;

        for (const row of (rows ?? []) as Record<string, any>[]) {
          for (const meal of MEALS) {
            const at = timeToMin(row[`${meal}_time`] ?? null);
            if (at == null) continue;
            const diff = nowMin - at;
            if (diff < 0 || diff >= WINDOW) continue;
            if (row[`${meal}_prompt_date`] === ymd) continue;

            const title = `How was ${LABEL[meal]}?`;
            const body = "Tap to tell us — it helps us send you better meals.";
            try {
              await supabaseAdmin
                .from("notifications")
                .insert({ user_id: row.user_id, title, body, link: "/plan" });
              await sendPushToUserIds([row.user_id], {
                type: "general",
                title,
                body,
                url: "/plan",
                tag: `feedback-${meal}-${ymd}`,
              });
              const patch: Record<string, string> = {};
              patch[`${meal}_prompt_date`] = ymd;
              await (supabaseAdmin.from("meal_signups") as any).update(patch).eq("id", row.id);
              sent++;
            } catch (e) {
              console.error("meal feedback prompt error", e);
            }
          }
        }

        return new Response(JSON.stringify({ ok: true, sent, checked: rows?.length ?? 0 }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
