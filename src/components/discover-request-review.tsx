import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, ChevronRight, Clock, Facebook, Loader2, MapPin, Phone, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FALLBACK_DISH_IMG } from "@/components/chef-profile";
import { supabase } from "@/integrations/supabase/client";
import { DISCOVER_STATUSES, type DiscoverOrderRow, type DiscoverStatus } from "@/lib/discover";
import { notifyCustomerDiscoverUpdate } from "@/lib/discover.functions";
import { adminDeleteDiscoverRequestFn } from "@/lib/admin-delete-discover.functions";


export type DiscoverChefContact = {
  id: string;
  name: string;
  area: string | null;
  address?: string | null;
  contact_phone: string | null;
  contact_facebook: string | null;
  bkash_number?: string | null;
};

type Group = { key: string; items: DiscoverOrderRow[] };

function groupRows(rows: DiscoverOrderRow[]): Group[] {
  const groups: Group[] = [];
  for (const r of rows) {
    const key = r.request_group_id ?? `single-${r.id}`;
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(r);
    else groups.push({ key, items: [r] });
  }
  return groups;
}

/** Soft two-tone chime so the admin hears new Discover requests. */
export function playRequestChime() {
  try {
    const Ctx =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.18 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.18);
      osc.stop(now + i * 0.18 + 0.4);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 1200);
    navigator.vibrate?.([120, 60, 120]);
  } catch {
    /* sound is a nice-to-have */
  }
}

/** Live count of Discover requests still waiting for a bill. */
export function usePendingDiscoverRequests(chefId?: string) {
  const [count, setCount] = useState(0);
  const seen = useRef<number | null>(null);

  const load = useCallback(async () => {
    let q = supabase.from("discover_orders").select("id", { count: "exact", head: true }).eq("status", "Requested");
    if (chefId) q = q.eq("chef_id", chefId);
    const { count: c } = await q;
    const next = c ?? 0;
    if (seen.current !== null && next > seen.current) playRequestChime();
    seen.current = next;
    setCount(next);
  }, [chefId]);

  useEffect(() => {
    load();
    const ch = supabase
      .channel(`admin-discover-pending${chefId ?? ""}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "discover_orders" }, () => load())
      .subscribe();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    const timer = window.setInterval(load, 20000);
    return () => {
      supabase.removeChannel(ch);
      window.removeEventListener("focus", onFocus);
      window.clearInterval(timer);
    };
  }, [load, chefId]);

  return count;
}

const STATUS_TONE: Record<DiscoverStatus, string> = {
  Requested: "bg-mango/20 text-cocoa border-mango/50",
  Confirmed: "bg-leaf/15 text-leaf border-leaf/40",
  Preparing: "bg-turmeric/20 text-cocoa border-turmeric/50",
  "Out for Delivery": "bg-primary/15 text-primary border-primary/40",
  Delivered: "bg-leaf/15 text-leaf border-leaf/40",
  Cancelled: "bg-destructive/10 text-destructive border-destructive/30",
};

export function DiscoverRequestsTable({ chefId }: { chefId?: string }) {
  const [rows, setRows] = useState<DiscoverOrderRow[]>([]);
  const [chefs, setChefs] = useState<Record<string, DiscoverChefContact>>({});
  const [loading, setLoading] = useState(true);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    let query = supabase.from("discover_orders").select("*").order("created_at", { ascending: false });
    if (chefId) query = query.eq("chef_id", chefId);
    const { data } = await query;
    const list = (data ?? []) as unknown as DiscoverOrderRow[];
    setRows(list);
    const ids = Array.from(new Set(list.map((r) => r.chef_id)));
    if (ids.length > 0) {
      const { data: chefRows } = await supabase
        .from("chefs")
        .select("id, name, area, address, contact_phone, contact_facebook, bkash_number")
        .in("id", ids);
      const m: Record<string, DiscoverChefContact> = {};
      for (const c of ((chefRows ?? []) as unknown as DiscoverChefContact[])) m[c.id] = c;
      setChefs(m);
    }
    setLoading(false);
  }, [chefId]);

  useEffect(() => {
    load();
    const ch = supabase
      .channel(`admin-discover-orders${chefId ?? ""}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "discover_orders" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [load, chefId]);

  const groups = useMemo(() => groupRows(rows), [rows]);
  const open = groups.find((g) => g.key === openKey) ?? null;

  if (loading) {
    return (
      <div className="py-10 grid place-items-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (groups.length === 0) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">No Discover requests yet.</Card>;
  }

  return (
    <div className="space-y-2.5">
      {groups.map((g) => {
        const head = g.items[0];
        const chef = chefs[head.chef_id];
        const total = g.items.reduce((s, i) => s + (i.food_total ?? 0) + (i.delivery_charge ?? 0), 0);
        return (
          <div
            key={g.key}
            className="relative rounded-2xl border border-border bg-card hover:border-primary/50 transition"
          >
            <button
              type="button"
              onClick={() => setOpenKey(g.key)}
              data-testid={`admin-discover-group-${g.key}`}
              className="w-full text-left p-3 pr-11 flex items-center gap-3"
            >
              <div className="flex -space-x-3 shrink-0">
                {g.items.slice(0, 3).map((it) => (
                  <img
                    key={it.id}
                    src={it.photo_url || FALLBACK_DISH_IMG}
                    alt={it.dish_name}
                    className="w-14 h-14 rounded-xl object-cover border-2 border-card"
                    loading="lazy"
                  />
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  DSC-{head.id.slice(0, 6).toUpperCase()} ·{" "}
                  {new Date(head.created_at).toLocaleString([], {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <div className="font-semibold truncate">
                  {head.dish_name}
                  {g.items.length > 1 ? ` +${g.items.length - 1} more` : ` × ${head.qty}`}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {chef?.name ?? "Discover kitchen"} · {head.customer_name}
                </div>
              </div>
              <div className="shrink-0 text-right space-y-1">
                <span
                  className={`inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${STATUS_TONE[head.status]}`}
                  data-testid={`group-status-${g.key}`}
                >
                  {head.status}
                </span>
                <div className="text-xs font-bold text-cocoa">{total > 0 ? `৳${total}` : "No bill yet"}</div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
            <DeleteRequestButton
              group={g}
              onDeleted={load}
              className="absolute top-1.5 right-1.5"
            />
          </div>
        );
      })}

      <RequestDetailDialog
        group={open}
        chef={open ? (chefs[open.items[0].chef_id] ?? null) : null}
        onClose={() => setOpenKey(null)}
        onSaved={load}
      />
    </div>
  );
}

/** Hard-delete a Discover request (and its reviews/notifications) with a confirm step. */
function DeleteRequestButton({
  group,
  onDeleted,
  onDone,
  className,
  label,
}: {
  group: Group;
  onDeleted: () => void;
  onDone?: () => void;
  className?: string;
  label?: string;
}) {
  const del = useServerFn(adminDeleteDiscoverRequestFn);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const head = group.items[0];
      await del({
        data: head.request_group_id
          ? { groupId: head.request_group_id }
          : { orderId: head.id },
      });
      toast.success("Request deleted");
      setConfirm(false);
      onDeleted();
      onDone?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={(e) => {
          e.stopPropagation();
          setConfirm(true);
        }}
        data-testid={`delete-discover-${group.key}`}
        className={`text-destructive hover:bg-destructive/10 ${label ? "" : "h-8 w-8 p-0"} ${className ?? ""}`}
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        {label ? <span className="ml-1.5">{label}</span> : null}
      </Button>

      <Dialog open={confirm} onOpenChange={(o) => !o && setConfirm(false)}>
        <DialogContent className="rounded-3xl max-w-[92vw] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this request?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Everything goes: the order rows, any rating or comment the customer left, and its
            notifications. It will look like it was never placed. This can’t be undone.
          </p>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => setConfirm(false)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={busy}
              onClick={run}
              data-testid="confirm-delete-discover"
            >
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}


function RequestDetailDialog({
  group,
  chef,
  onClose,
  onSaved,
}: {
  group: Group | null;
  chef: DiscoverChefContact | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [delivery, setDelivery] = useState("");
  const [eta, setEta] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const head = group?.items[0] ?? null;

  useEffect(() => {
    if (!group) return;
    const p: Record<string, string> = {};
    for (const it of group.items) {
      const each = it.food_total != null && it.qty > 0 ? it.food_total / it.qty : (it.unit_price ?? 0);
      p[it.id] = each ? String(each) : "";
    }
    setPrices(p);
    setDelivery(String(group.items.reduce((s, i) => s + (i.delivery_charge ?? 0), 0) || ""));
    setEta(group.items[0].eta_text ?? "");
    setNote(group.items[0].admin_note ?? "");
  }, [group?.key]);

  const foodTotal = (group?.items ?? []).reduce((s, it) => s + (Number(prices[it.id] || 0) || 0) * it.qty, 0);
  const deliveryFee = Number(delivery || 0) || 0;
  const grand = foodTotal + deliveryFee;

  const sendBill = async () => {
    if (!group || !head) return;
    if (foodTotal <= 0) {
      toast.error("Enter item prices first");
      return;
    }
    setSaving(true);
    let failed: string | null = null;
    for (let i = 0; i < group.items.length; i++) {
      const it = group.items[i];
      const { error } = await supabase
        .from("discover_orders")
        .update({
          unit_price: Number(prices[it.id] || 0) || null,
          food_total: (Number(prices[it.id] || 0) || 0) * it.qty,
          delivery_charge: i === 0 ? deliveryFee : 0,
          eta_text: eta.trim() || null,
          admin_note: note.trim() || null,
          status: it.status === "Requested" ? "Confirmed" : it.status,
          confirmed_at: new Date().toISOString(),
        })
        .eq("id", it.id);
      if (error) failed = error.message;
    }
    setSaving(false);
    if (failed) return toast.error(failed);
    notifyCustomerDiscoverUpdate({
      data: {
        requestId: head.id,
        title: "Order confirmed ✅",
        body: `Food ৳${foodTotal} + delivery ৳${deliveryFee} = ৳${grand}${eta ? ` · ${eta}` : ""}`,
      },
    }).catch(() => {});
    toast.success("Bill sent · marked Confirmed");
    onSaved();
    onClose();
  };

  const setStatus = async (status: DiscoverStatus) => {
    if (!group || !head) return;
    const patch: { status: DiscoverStatus; delivered_at?: string; cancelled_at?: string } = { status };
    if (status === "Delivered") patch.delivered_at = new Date().toISOString();
    if (status === "Cancelled") patch.cancelled_at = new Date().toISOString();
    const { error } = await supabase
      .from("discover_orders")
      .update(patch)
      .in("id", group.items.map((i) => i.id));
    if (error) return toast.error(error.message);
    notifyCustomerDiscoverUpdate({
      data: {
        requestId: head.id,
        title: status === "Cancelled" ? "Request cancelled" : `Order ${status.toLowerCase()}`,
        body:
          status === "Out for Delivery"
            ? "Your food is on the way!"
            : status === "Delivered"
              ? "Delivered — enjoy your meal!"
              : `Your Discover order is now ${status}.`,
      },
    }).catch(() => {});
    toast.success(`Marked ${status}`);
    onSaved();
  };

  return (
    <Dialog open={!!group} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="rounded-3xl max-h-[88vh] p-4 sm:p-6"
        data-testid="discover-request-detail"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Request {head ? `DSC-${head.id.slice(0, 6).toUpperCase()}` : ""}
            {head && (
              <Badge variant="secondary" className="text-[10px]">
                {head.status}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {group && head && (
          <div className="space-y-4">
            {/* Customer */}
            <section className="rounded-2xl border border-border p-3 space-y-1">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Customer</div>
              <div className="font-semibold">{head.customer_name}</div>
              <a href={`tel:${head.phone}`} className="text-sm text-primary inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> {head.phone}
              </a>
              <div className="text-xs text-muted-foreground flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {head.address}
              </div>
              {head.preferred_time && (
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Preferred: {head.preferred_time}
                </div>
              )}
              {head.notes && <div className="text-xs text-muted-foreground">Notes: {head.notes}</div>}
            </section>

            {/* Chef */}
            <section className="rounded-2xl border border-border p-3 space-y-1" data-testid="detail-chef-info">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Kitchen</div>
              <div className="font-semibold">
                {chef?.name ?? "Discover kitchen"}
                {chef?.area ? <span className="text-muted-foreground font-normal"> · {chef.area}</span> : null}
              </div>
              {chef?.contact_phone && (
                <a href={`tel:${chef.contact_phone}`} className="text-sm text-primary inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> {chef.contact_phone}
                </a>
              )}
              {chef?.contact_facebook && (
                <a
                  href={chef.contact_facebook.startsWith("http") ? chef.contact_facebook : `https://facebook.com/${chef.contact_facebook}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-primary flex items-center gap-1.5 break-all"
                >
                  <Facebook className="w-3.5 h-3.5 shrink-0" /> {chef.contact_facebook}
                </a>
              )}
              {chef?.bkash_number && (
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" /> bKash {chef.bkash_number}
                </div>
              )}
            </section>

            {/* Bill */}
            <section className="rounded-2xl border border-border p-3 space-y-3">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Bill</div>
              {group.items.map((it) => (
                <div key={it.id} className="flex items-center gap-2" data-testid={`bill-item-${it.id}`}>
                  <img
                    src={it.photo_url || FALLBACK_DISH_IMG}
                    alt={it.dish_name}
                    className="w-11 h-11 rounded-xl object-cover border border-border shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{it.dish_name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      × {it.qty}
                      {it.unit_price ? ` · listed ৳${it.unit_price}` : ""}
                    </div>
                  </div>
                  <div className="shrink-0 w-[72px]">
                    <Input
                      type="number"
                      inputMode="numeric"
                      value={prices[it.id] ?? ""}
                      onChange={(e) => setPrices((p) => ({ ...p, [it.id]: e.target.value }))}
                      placeholder="৳"
                      className="h-9 text-sm px-2"
                      data-testid={`bill-price-${it.id}`}
                    />
                  </div>
                  <div className="shrink-0 w-14 text-right text-sm font-bold">
                    ৳{(Number(prices[it.id] || 0) || 0) * it.qty}
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <Label htmlFor="dd-delivery" className="text-xs">
                    Delivery fee (৳)
                  </Label>
                  <Input
                    id="dd-delivery"
                    type="number"
                    inputMode="numeric"
                    value={delivery}
                    onChange={(e) => setDelivery(e.target.value)}
                    className="h-9"
                    data-testid="cd-delivery"
                  />
                </div>
                <div>
                  <Label htmlFor="dd-eta" className="text-xs">
                    ETA
                  </Label>
                  <Input
                    id="dd-eta"
                    value={eta}
                    onChange={(e) => setEta(e.target.value)}
                    placeholder="45–60 minutes"
                    className="h-9"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-muted/40 p-3 text-sm space-y-1">
                <div className="flex justify-between text-muted-foreground">
                  <span>Food total</span>
                  <span data-testid="bill-food-total">৳{foodTotal}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery fee</span>
                  <span>৳{deliveryFee}</span>
                </div>
                <div className="flex justify-between font-black text-cocoa border-t border-border pt-1">
                  <span>Grand total</span>
                  <span data-testid="bill-grand-total">৳{grand}</span>
                </div>
              </div>

              <div>
                <Label htmlFor="dd-note" className="text-xs">
                  Note to customer (optional)
                </Label>
                <Textarea id="dd-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>

              <Button onClick={sendBill} disabled={saving} className="w-full" data-testid="send-bill">
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Send bill & confirm
              </Button>
            </section>

            <div className="flex flex-wrap gap-1.5">
              {DISCOVER_STATUSES.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={head.status === s ? "default" : "outline"}
                  onClick={() => setStatus(s)}
                  data-testid={`set-status-${s.replace(/\s+/g, "-")}`}
                  className="text-xs"
                >
                  {s}
                </Button>
              ))}
            </div>

            <div className="pt-1 border-t border-border">
              <DeleteRequestButton
                group={group}
                onDeleted={onSaved}
                onDone={onClose}
                label="Delete request permanently"
                className="w-full justify-center h-9"
              />
            </div>

          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Small bell + count used on the Requests tab trigger. */
export function RequestsTabLabel({ chefId }: { chefId?: string }) {
  const pending = usePendingDiscoverRequests(chefId);
  return (
    <span className="inline-flex items-center gap-1.5">
      Requests
      {pending > 0 && (
        <span
          className="inline-flex items-center gap-0.5 rounded-full bg-mango text-cocoa text-[10px] font-black px-1.5 h-[18px]"
          data-testid="discover-requests-badge"
        >
          <Bell className="w-2.5 h-2.5" />
          {pending}
        </span>
      )}
    </span>
  );
}
