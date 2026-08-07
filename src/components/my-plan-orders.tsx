import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, CheckCircle2, Clock, RefreshCw, Trash2, AlertTriangle, Phone } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { deleteMyPlanOrderFn } from "@/lib/plan-orders-delete.functions";
import {
  OrderCard,
  OrderMeta,
  OrderPanel,
  OrderSectionHeading,
  OrderStatusPill,
  orderActionClass,
  type OrderTone,
} from "@/components/order-card";


type PlanOrder = {
  id: string;
  plan_title: string;
  price_total: number;
  start_date: string;
  end_date: string;
  status: string;
  payment_status: string;
  auto_renew: boolean;
  preferred_time: string | null;
  preferred_days: string[] | null;
  chefs: { name: string | null; bkash_number: string | null } | null;
};

export function MyPlanOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<PlanOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const deletePlanOrder = useServerFn(deleteMyPlanOrderFn);

  async function handleDelete(id: string) {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      toast.error("Please tell the chef why (at least 3 characters)");
      return;
    }
    setDeleting(true);
    try {
      await deletePlanOrder({ data: { orderId: id, reason: trimmed } });
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setConfirmId(null);
      setReason("");
      toast.success("Plan order cancelled");
    } catch {
      toast.error("Couldn't cancel. Try again.");
    } finally {
      setDeleting(false);
    }
  }


  useEffect(() => {
    if (!user) { setOrders([]); setLoaded(true); return; }
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("daily_meal_orders")
        .select("id,plan_title,price_total,start_date,end_date,status,payment_status,auto_renew,preferred_time,preferred_days,chef_id")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      const rows = (data ?? []) as unknown as Array<PlanOrder & { chef_id: string }>;
      const chefIds = Array.from(new Set(rows.map((r) => r.chef_id).filter(Boolean)));
      let chefMap = new Map<string, { name: string | null; bkash_number: string | null }>();
      if (chefIds.length > 0) {
        const { data: chefs } = await supabase
          .from("chefs_public")
          .select("id,name,bkash_number")
          .in("id", chefIds);
        chefMap = new Map((chefs ?? []).filter((c): c is { id: string; name: string | null; bkash_number: string | null } => !!c.id).map((c) => [c.id, { name: c.name, bkash_number: c.bkash_number }]));
      }
      const merged = rows.map((r) => ({ ...r, chefs: chefMap.get(r.chef_id) ?? null }));
      if (alive) { setOrders(merged); setLoaded(true); }
    })();
    return () => { alive = false; };
  }, [user]);

  if (!loaded || orders.length === 0) return null;

  return (
    <section className="mb-6">
      <OrderSectionHeading icon={<Calendar className="w-3.5 h-3.5" />} title="30 Day Meal Plans" />
      <div className="space-y-3">
        {orders.map((o) => {
          const today = new Date(); today.setHours(0,0,0,0);
          const start = new Date(o.start_date); start.setHours(0,0,0,0);
          const end = new Date(o.end_date); end.setHours(0,0,0,0);
          const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
          const elapsed = Math.min(totalDays, Math.max(0, Math.ceil((today.getTime() - start.getTime()) / 86400000)));
          const pct = Math.round((elapsed / totalDays) * 100);
          const remaining = Math.max(0, totalDays - elapsed);

          const approved = o.status === "active" && o.payment_status === "paid";
          const pending = !approved && o.status !== "cancelled" && o.status !== "completed";
          const finished = o.status === "completed" || end.getTime() <= today.getTime();

          const badge: { text: string; tone: OrderTone } =
            o.status === "cancelled" ? { text: "Cancelled", tone: "bad" } :
            finished && approved ? { text: "Completed", tone: "good" } :
            approved ? { text: "Approved · Active", tone: "good" } :
            o.payment_status === "submitted" ? { text: "Payment under review", tone: "warn" } :
            o.payment_status === "rejected" ? { text: "Payment rejected", tone: "bad" } :
            { text: "Waiting for chef", tone: "muted" };

          return (
            <OrderCard
              key={o.id}
              tone={badge.tone}
              code="30 Day Plan"
              title={o.plan_title}
              subtitle={`${o.chefs?.name ?? "Chef"}${o.preferred_time ? ` · ${o.preferred_time}` : ""}`}
              status={<OrderStatusPill tone={badge.tone}>{badge.text}</OrderStatusPill>}
              aside={<OrderMeta>৳{o.price_total.toLocaleString()}</OrderMeta>}
              footer={
                <>
                  {o.chefs?.bkash_number && (
                    <a href={`tel:${o.chefs.bkash_number}`} className={orderActionClass.ghost}>
                      <Phone className="w-3.5 h-3.5" /> Call {o.chefs.name ?? "chef"}
                    </a>
                  )}
                  {o.status !== "cancelled" && o.status !== "completed" && (
                    <button
                      onClick={() => setConfirmId(o.id)}
                      aria-label="Cancel plan order"
                      className={orderActionClass.danger}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </>
              }
            >
              {approved && !finished && (
                <OrderPanel>
                  <div className="flex items-center justify-between text-[11px] text-cocoa/60 mb-1.5">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Day {elapsed} of {totalDays}</span>
                    <span>{remaining}d left</span>
                  </div>
                  <div className="h-2 rounded-full bg-cocoa/10 overflow-hidden">
                    <div className="h-full bg-turmeric transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-2 text-[10px] text-cocoa/45">{o.start_date} → {o.end_date}</div>
                </OrderPanel>
              )}

              {finished && approved && (
                <OrderPanel>
                  <div className="flex items-center gap-1.5 text-xs text-leaf font-bold">
                    <CheckCircle2 className="w-4 h-4" /> Month finished{o.auto_renew ? " — auto renew on" : ""}
                  </div>
                </OrderPanel>
              )}

              {pending && (
                <OrderPanel>
                  <p className="text-[11px] text-cocoa/60">
                    The chef will approve your plan soon. You'll get a notification once it's active.
                  </p>
                </OrderPanel>
              )}

              {o.auto_renew && approved && !finished && (
                <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-cocoa/50">
                  <RefreshCw className="w-3 h-3" /> Auto renew ON
                </div>
              )}
            </OrderCard>
          );
        })}
      </div>


      {confirmId && typeof document !== "undefined" && (() => {
        const order = orders.find((o) => o.id === confirmId);
        if (!order) return null;
        const wasPaid = order.payment_status === "paid" || order.payment_status === "submitted";
        return createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-cocoa/40 backdrop-blur-sm"
            onClick={() => !deleting && setConfirmId(null)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-cream p-5 shadow-2xl border border-cocoa/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-9 h-9 rounded-full bg-mango/20 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-cocoa" />
                </div>
                <h3 className="font-display font-black text-cocoa text-lg">Cancel this plan order?</h3>
              </div>
              <p className="text-sm text-cocoa/70 leading-relaxed">
                Cancelling will remove your 30-day plan request and notify the chef.
              </p>
              {wasPaid && (
                <div className="mt-3 rounded-xl bg-red-50 border border-red-200 p-3 text-[12px] text-red-700 leading-relaxed">
                  <strong className="block mb-0.5">Heads up — payment already sent.</strong>
                  If you've already paid for this plan, cancelling here will not refund you automatically. Please confirm with the chef or contact support before proceeding, or your payment may be lost.
                </div>
              )}
              <div className="mt-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-cocoa/60 mb-1">
                  Reason (shared with chef)
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  disabled={deleting}
                  rows={3}
                  maxLength={500}
                  placeholder="e.g. Change of plans, schedule no longer works…"
                  className="w-full rounded-xl border border-cocoa/15 bg-white p-3 text-sm text-cocoa placeholder:text-cocoa/40 focus:outline-none focus:ring-2 focus:ring-turmeric/40 resize-none"
                />
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => { setConfirmId(null); setReason(""); }}
                  disabled={deleting}
                  className="flex-1 h-11 rounded-full border border-cocoa/15 bg-white font-bold text-cocoa text-sm"
                >
                  Keep order
                </button>
                <button
                  onClick={() => handleDelete(confirmId)}
                  disabled={deleting || reason.trim().length < 3}
                  className="flex-1 h-11 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm disabled:opacity-60"
                >
                  {deleting ? "Cancelling…" : "Cancel & delete"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        );

      })()}
    </section>
  );

}
