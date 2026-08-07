import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, Compass, RotateCcw, Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  discoverGrandTotal,
  etaDeadline,
  formatCountdown,
  isDiscoverPriced,
  useMyDiscoverOrders,
  type DiscoverOrderRow,
  type DiscoverStatus,
} from "@/lib/discover";
import { DiscoverRequestDialog, type RequestTarget } from "@/components/discover-request-dialog";


const STATUS_STYLE: Record<DiscoverStatus, string> = {
  Requested: "bg-turmeric/20 text-cocoa border-turmeric/50",
  Confirmed: "bg-leaf/15 text-leaf border-leaf/40",
  Preparing: "bg-mango/20 text-cocoa border-mango/50",
  "Out for Delivery": "bg-primary/15 text-primary border-primary/40",
  Delivered: "bg-leaf/15 text-leaf border-leaf/40",
  Cancelled: "bg-destructive/10 text-destructive border-destructive/30",
};

/** Customer-facing Discover requests, shown inside My orders. */
export function MyDiscoverOrders() {
  const { user } = useAuth();
  const { orders } = useMyDiscoverOrders(user?.id ?? null);
  const [chefNames, setChefNames] = useState<Record<string, string>>({});
  const [reorder, setReorder] = useState<RequestTarget | null>(null);
  const [rateTarget, setRateTarget] = useState<{ order: DiscoverOrderRow; chefName: string } | null>(null);
  const [reviewed, setReviewed] = useState<Record<string, true>>({});

  const chefIds = useMemo(() => Array.from(new Set(orders.map((o) => o.chef_id))), [orders]);
  const orderIds = useMemo(() => orders.map((o) => o.id), [orders]);

  useEffect(() => {
    if (chefIds.length === 0) return;
    let active = true;
    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase.from("chefs_public" as any) as any).select("id, name, area").in("id", chefIds);
      if (!active) return;
      const map: Record<string, string> = {};
      for (const c of ((data ?? []) as Array<{ id: string; name: string }>)) map[c.id] = c.name;
      setChefNames(map);
    })();
    return () => {
      active = false;
    };
  }, [chefIds.join(",")]);

  useEffect(() => {
    if (orderIds.length === 0) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("discover_reviews")
        .select("order_id")
        .in("order_id", orderIds);
      if (!active) return;
      const map: Record<string, true> = {};
      for (const r of ((data ?? []) as Array<{ order_id: string }>)) map[r.order_id] = true;
      setReviewed(map);
    })();
    return () => {
      active = false;
    };
  }, [orderIds.join(",")]);

  if (orders.length === 0) return null;

  const active = orders.filter((o) => o.status !== "Delivered" && o.status !== "Cancelled");
  const done = orders.filter((o) => o.status === "Delivered" || o.status === "Cancelled");

  return (
    <section className="mb-6" data-testid="my-discover-orders">
      <h2 className="font-display font-black text-lg text-cocoa flex items-center gap-2 mb-2">
        <Compass className="w-4 h-4 text-mango" /> Discover requests
      </h2>
      <div className="space-y-3">
        {[...active, ...done].map((o) => (
          <DiscoverOrderCard
            key={o.id}
            order={o}
            chefName={chefNames[o.chef_id] ?? "Discover kitchen"}
            reviewed={!!reviewed[o.id]}
            onRate={() => setRateTarget({ order: o, chefName: chefNames[o.chef_id] ?? "Discover kitchen" })}
            onReorder={() =>
              setReorder({
                chef: { id: o.chef_id, name: chefNames[o.chef_id] ?? "Discover kitchen", area: "" },
                dish: { id: o.dish_id ?? "", name: o.dish_name, price: o.unit_price ?? 0, photo_url: null },
              })
            }
          />
        ))}
      </div>
      <DiscoverRequestDialog target={reorder} onClose={() => setReorder(null)} />
      {rateTarget && (
        <DiscoverReviewDialog
          order={rateTarget.order}
          chefName={rateTarget.chefName}
          onClose={(done) => {
            if (done) setReviewed((m) => ({ ...m, [rateTarget.order.id]: true }));
            setRateTarget(null);
          }}
        />
      )}
    </section>
  );
}

/** Star rating + written comment for a Discover kitchen. */
function DiscoverReviewDialog({
  order,
  chefName,
  onClose,
}: {
  order: DiscoverOrderRow;
  chefName: string;
  onClose: (done: boolean) => void;
}) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!user) return;
    const body = comment.trim();
    if (body.length < 3) return toast.error("Please write a few words about your experience");
    setBusy(true);
    const { error } = await supabase.from("discover_reviews").insert({
      order_id: order.id,
      customer_id: user.id,
      chef_id: order.chef_id,
      rating,
      comment: body.slice(0, 500),
    });
    setBusy(false);
    if (error) {
      if (/duplicate key|already exists/i.test(error.message)) {
        toast.error("You've already reviewed this request.");
        return onClose(true);
      }
      return toast.error("Couldn't save your review right now. Please try again.");
    }
    toast.success("Thanks for the review! ⭐");
    onClose(true);
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/60 grid place-items-center p-4" onClick={() => onClose(false)}>
      <div
        className="bg-background rounded-3xl p-6 max-w-sm w-full"
        onClick={(e) => e.stopPropagation()}
        data-testid="discover-review-dialog"
      >
        <h3 className="font-display font-bold text-xl text-cocoa">Rate {chefName}</h3>
        <p className="text-sm text-muted-foreground mt-1">How was {order.dish_name}?</p>
        <div className="flex gap-2 my-4 justify-center">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setRating(n)}
              aria-label={`${n} star`}
              className="transition hover:scale-110"
            >
              <Star
                className={`w-8 h-8 ${n <= rating ? "fill-turmeric text-turmeric" : "text-muted-foreground"}`}
              />
            </button>
          ))}
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Tell others about the food, packaging and taste…"
          className="w-full rounded-2xl border border-border bg-cream px-3 py-2 text-sm text-cocoa outline-none focus:border-primary"
          data-testid="discover-review-comment"
        />
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => onClose(false)}
            className="flex-1 rounded-full border border-border px-4 py-2.5 text-sm font-bold text-cocoa"
          >
            Later
          </button>
          <button
            onClick={submit}
            disabled={busy}
            data-testid="discover-review-submit"
            className="flex-1 rounded-full bg-cocoa text-cream px-4 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {busy ? "Saving…" : "Submit review"}
          </button>
        </div>
      </div>
    </div>
  );
}


function DiscoverOrderCard({
  order,
  chefName,
  reviewed,
  onRate,
  onReorder,
}: {
  order: DiscoverOrderRow;
  chefName: string;
  reviewed: boolean;
  onRate: () => void;
  onReorder: () => void;

}) {
  const priced = isDiscoverPriced(order);
  const grand = discoverGrandTotal(order);
  const isDone = order.status === "Delivered";

  return (
    <article className="rounded-2xl border border-border bg-cream p-4" data-testid={`discover-order-${order.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
            DSC-{order.id.slice(0, 6).toUpperCase()}
          </div>
          <div className="font-display font-bold text-cocoa truncate">
            {order.dish_name} × {order.qty}
          </div>
          <div className="text-xs text-muted-foreground">Requested from {chefName}</div>
        </div>
        <span
          className={`shrink-0 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${STATUS_STYLE[order.status]}`}
          data-testid={`discover-status-${order.id}`}
        >
          {order.status}
        </span>
      </div>

      {order.status === "Requested" ? (
        <p className="mt-3 text-xs text-muted-foreground rounded-xl bg-background border border-border px-3 py-2">
          Waiting for confirmation. We usually confirm within 2 minutes.
        </p>
      ) : priced ? (
        <div className="mt-3 rounded-xl bg-background border border-border p-3 text-xs space-y-1">
          <div className="flex justify-between text-muted-foreground">
            <span>Food total</span>
            <span data-testid={`discover-food-${order.id}`}>৳{order.food_total}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Delivery charge</span>
            <span data-testid={`discover-delivery-${order.id}`}>৳{order.delivery_charge ?? 0}</span>
          </div>
          <div className="flex justify-between font-bold text-cocoa pt-1 border-t border-border">
            <span>Grand total</span>
            <span data-testid={`discover-total-${order.id}`}>৳{grand}</span>
          </div>
          {order.admin_note && <div className="pt-1 text-muted-foreground">{order.admin_note}</div>}
        </div>
      ) : null}

      {!isDone && order.status !== "Cancelled" && priced && (
        <EtaTracker order={order} />
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[10px] text-muted-foreground">
          {new Date(order.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </span>
        {isDone && (
          <div className="flex gap-2">
            <button
              onClick={onReorder}
              className="inline-flex items-center gap-1 text-xs font-bold rounded-full bg-cocoa text-cream px-3 py-1.5 hover:bg-leaf transition"
            >
              <RotateCcw className="w-3 h-3" /> Reorder
            </button>
            <button
              onClick={onRate}
              disabled={reviewed}
              data-testid={`discover-rate-${order.id}`}
              className="inline-flex items-center gap-1 text-xs font-bold rounded-full border border-border px-3 py-1.5 text-cocoa hover:border-primary transition disabled:opacity-60"
            >
              <Star className={`w-3 h-3 ${reviewed ? "fill-turmeric text-turmeric" : ""}`} />{" "}
              {reviewed ? "Rated" : "Rate order"}
            </button>

          </div>
        )}
      </div>
    </article>
  );
}

/** Live ETA countdown; once it runs out the customer can confirm delivery. */
function EtaTracker({ order }: { order: DiscoverOrderRow }) {
  const deadline = etaDeadline(order);
  const [now, setNow] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (deadline == null) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [deadline]);

  const left = deadline == null ? 0 : deadline - now;
  const running = deadline != null && left > 0;

  const markReceived = async () => {
    setSaving(true);
    const { error } = await supabase.rpc("discover_customer_mark_received" as never, { _id: order.id } as never);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Thanks! Enjoy your meal 🍽️");
  };

  if (running) {
    return (
      <div
        className="mt-3 rounded-xl border border-turmeric/50 bg-turmeric/10 px-3 py-2 flex items-center justify-between"
        data-testid={`discover-eta-timer-${order.id}`}
      >
        <span className="text-xs text-cocoa flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" /> Arriving in
        </span>
        <span className="font-display font-black text-cocoa tabular-nums">{formatCountdown(left)}</span>
      </div>
    );
  }

  return (
    <button
      onClick={markReceived}
      disabled={saving}
      data-testid={`discover-received-${order.id}`}
      className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-leaf text-cream text-xs font-bold px-3 py-2.5 disabled:opacity-60"
    >
      <CheckCircle2 className="w-4 h-4" /> I have received the food
    </button>
  );
}
