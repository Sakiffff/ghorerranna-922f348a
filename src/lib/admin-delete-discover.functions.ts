import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Admin-only: erase a Discover request (single row or a whole request group)
 * along with every trace of it — reviews, comments and notifications.
 */
export const adminDeleteDiscoverRequestFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderId: z.string().uuid().optional(),
        groupId: z.string().uuid().optional(),
      })
      .refine((v) => !!v.orderId || !!v.groupId, "orderId or groupId required")
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { supabase, userId } = context;

    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) throw new Error("Not authorized");

    // Collect every row belonging to this request
    let q = supabaseAdmin.from("discover_orders").select("id, chef_id, request_group_id");
    q = data.groupId ? q.eq("request_group_id", data.groupId) : q.eq("id", data.orderId!);
    const { data: rows, error: findErr } = await q;
    if (findErr) throw new Error(findErr.message);
    const list = (rows ?? []) as { id: string; chef_id: string; request_group_id: string | null }[];
    if (list.length === 0) return { ok: true, deleted: 0 };

    // If a single row was targeted but it belongs to a group, wipe the group
    const groupId = data.groupId ?? list[0].request_group_id;
    let ids = list.map((r) => r.id);
    if (!data.groupId && groupId) {
      const { data: siblings } = await supabaseAdmin
        .from("discover_orders")
        .select("id")
        .eq("request_group_id", groupId);
      ids = ((siblings ?? []) as { id: string }[]).map((r) => r.id);
    }

    // Ratings + comments left on these orders
    await supabaseAdmin.from("discover_reviews").delete().in("order_id", ids);

    // Any notification that points at these orders
    for (const id of ids) {
      await supabaseAdmin.from("notifications").delete().like("link", `%${id}%`);
    }

    const { error: delErr } = await supabaseAdmin.from("discover_orders").delete().in("id", ids);
    if (delErr) throw new Error(delErr.message);

    return { ok: true, deleted: ids.length };
  });
