import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Admin marks a meal plan live with a chef name → notify the household. */
export const notifyPlanConnected = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ signupId: z.string().uuid(), chefName: z.string().min(1).max(120) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roleRow } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) throw new Error("Forbidden");

    const { data: signup } = await supabaseAdmin
      .from("meal_signups")
      .select("user_id")
      .eq("id", data.signupId)
      .maybeSingle();
    const userId = (signup as { user_id?: string } | null)?.user_id;
    if (!userId) return { notified: 0 };

    const title = "You're connected with a home chef 🎉";
    const body = `${data.chefName} will be cooking your daily meals. Your plan is live.`;
    await supabaseAdmin.from("notifications").insert({ user_id: userId, title, body, link: "/plan" });
    const { sendPushToUserIds } = await import("./push.functions");
    await sendPushToUserIds([userId], {
      type: "general",
      title,
      body,
      url: "/plan",
      tag: `plan-live-${data.signupId}`,
    });
    return { notified: 1 };
  });
