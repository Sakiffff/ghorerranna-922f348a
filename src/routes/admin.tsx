import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/data";
import { BrandedLoader } from "@/components/branded-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { formatBDT } from "@/lib/meal-pricing";
import { notifyPlanConnected } from "@/lib/plan-live.functions";
import { adminDeleteUser } from "@/lib/admin.functions";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, ChefHat, Radio, Search, Users } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Sign ups — GhorerRanna admin" },
      { name: "description", content: "Review meal-plan sign ups and connect households with home chefs." },
      { property: "og:title", content: "GhorerRanna admin" },
      { property: "og:description", content: "Sign ups and live orders." },
    ],
  }),
  component: AdminPage,
});

type Signup = {
  id: string;
  user_id: string;
  contact_name: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  cancel_requested_at: string | null;
  adults: number;
  big_kids: number;
  little_kids: number;
  plates_per_day: number;
  duration_days: number;
  diet: string;
  avoid: string[];
  avoid_other: string | null;
  breakfast_time: string | null;
  lunch_time: string | null;
  dinner_time: string | null;
  price_total: number;
  status: string;
  assigned_chef_id: string | null;
  is_live: boolean;
  admin_notes: string | null;
  live_chef_name: string | null;
  source_referrer: string | null;
  source_utm: string | null;
  source_platform: string | null;
  source_user_agent: string | null;
  created_at: string;
};

type ChefLite = { id: string; name: string | null; area: string | null };

function fmtTime(t: string | null) {
  if (!t) return "—";
  const [h, m] = t.split(":");
  const hr = Number(h);
  const ampm = hr >= 12 ? "PM" : "AM";
  const h12 = hr % 12 === 0 ? 12 : hr % 12;
  return `${h12}:${m} ${ampm}`;
}

function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();

  const [tab, setTab] = useState<"signups" | "live">("signups");
  const [rows, setRows] = useState<Signup[]>([]);
  const [chefs, setChefs] = useState<ChefLite[]>([]);
  const [busy, setBusy] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Signup | null>(null);

  const load = async () => {
    const [{ data: signups }, { data: chefRows }] = await Promise.all([
      supabase.from("meal_signups").select("*").order("created_at", { ascending: false }),
      supabase.from("chefs_public").select("id, name, area").order("name"),
    ]);
    setRows((signups ?? []) as Signup[]);
    setChefs((chefRows ?? []) as ChefLite[]);
    setBusy(false);
  };

  useEffect(() => {
    if (!isAdmin) return;
    load();
    const ch = supabase
      .channel("admin-meal-signups")
      .on("postgres_changes", { event: "*", schema: "public", table: "meal_signups" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [isAdmin]);

  const chefName = (id: string | null) => chefs.find((c) => c.id === id)?.name ?? null;

  const list = useMemo(() => {
    const base = rows.filter((r) => (tab === "live" ? r.is_live : true));
    if (!q.trim()) return base;
    const needle = q.toLowerCase();
    return base.filter((r) =>
      [r.contact_name, r.contact_phone, r.diet, chefName(r.assigned_chef_id)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle)),
    );
  }, [rows, tab, q, chefs]);

  const patch = async (id: string, values: Partial<Signup>) => {
    const { error } = await supabase.from("meal_signups").update(values).eq("id", id);
    if (error) {
      toast.error(error.message);
      return false;
    }
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...values } : r)));
    setOpen((o) => (o && o.id === id ? { ...o, ...values } : o));
    return true;
  };

  if (authLoading || adminLoading) return <BrandedLoader label="Checking your access…" />;

  if (!user || !isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-white p-6 text-center font-ui">
        <div>
          <h1 className="font-ui text-[20px] font-semibold text-ink">Not authorized</h1>
          <p className="mt-2 text-[13.5px] text-ink-muted">This area is for GhorerRanna admins only.</p>
          <Link to="/" className="mt-5 inline-block">
            <Button variant="outline" className="h-10 rounded-[8px] border-line text-[14px]">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const liveCount = rows.filter((r) => r.is_live).length;

  return (
    <div className="min-h-screen bg-white font-ui pb-24">
      <header className="sticky top-0 z-20 border-b border-line bg-white px-6 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <h1 className="font-ui text-[16px] font-semibold text-ink">GhorerRanna admin</h1>
          <Link to="/" className="rounded-[6px] px-2 py-1 text-[13px] text-ink-muted transition-colors duration-150 hover:text-ink">
            App
          </Link>
        </div>
        <div className="mx-auto mt-3 flex max-w-3xl gap-2">
          <TabBtn active={tab === "signups"} onClick={() => setTab("signups")} icon={Users} label="Sign Ups" count={rows.length} />
          <TabBtn active={tab === "live"} onClick={() => setTab("live")} icon={Radio} label="Live Orders" count={liveCount} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-6 py-6">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone or chef"
            className="h-10 rounded-[8px] border-line pl-9 text-[14px]"
          />
        </div>

        {busy ? (
          <p className="py-16 text-center text-[13.5px] text-ink-subtle">Loading…</p>
        ) : list.length === 0 ? (
          <p className="py-16 text-center text-[13.5px] text-ink-subtle">
            {tab === "live" ? "No live orders yet." : "No sign ups yet."}
          </p>
        ) : (
          <div className="space-y-2">
            {list.map((r) => {
              const people = r.adults + r.big_kids + r.little_kids;
              return (
                <button
                  key={r.id}
                  onClick={() => setOpen(r)}
                  className="w-full rounded-[10px] border border-line bg-white p-4 text-left transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-semibold text-ink">
                        {r.contact_name || "Unnamed household"}
                      </p>
                      <p className="mt-1 text-[13px] text-ink-muted">
                        {people} people · {r.plates_per_day} plates/day
                      </p>
                      <p className="text-[13px] text-ink-muted">
                        {r.duration_days === 15 ? "15 days" : "1 month"} · {r.diet} diet ·{" "}
                        {formatBDT(r.price_total)}
                      </p>
                      {(r.avoid.length > 0 || r.avoid_other) && (
                        <p className="mt-1 text-[12.5px] text-ink-subtle">
                          Avoids: {[...r.avoid, r.avoid_other].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <p className="mt-1 text-[12.5px] text-ink-subtle">
                        Breakfast {fmtTime(r.breakfast_time)} · Lunch {fmtTime(r.lunch_time)} · Dinner{" "}
                        {fmtTime(r.dinner_time)}
                      </p>
                    </div>
                    <div className="shrink-0 space-y-1 text-right">
                      <span
                        className={`inline-block rounded-[6px] border px-2 py-0.5 text-[11px] font-medium ${
                          r.is_live
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : r.assigned_chef_id
                              ? "border-brand bg-brand-tint text-ink"
                              : "border-line bg-surface-muted text-ink-muted"
                        }`}
                      >
                        {r.is_live ? "Live" : r.assigned_chef_id ? "Connected" : "New"}
                      </span>
                      {r.assigned_chef_id && (
                        <p className="text-[12px] text-ink-subtle">{chefName(r.assigned_chef_id) ?? "Chef"}</p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-12 flex justify-end gap-4 text-[12px] text-ink-subtle">
          <Link to="/old-home" className="underline underline-offset-4">
            View old home page
          </Link>
          <Link to="/old-admin" className="underline underline-offset-4">
            View old admin panel
          </Link>
        </div>
      </main>

      <SignupDetail
        signup={open}
        chefs={chefs}
        onClose={() => setOpen(null)}
        onPatch={patch}
        onDeleted={(id) => {
          setRows((rs) => rs.filter((r) => r.id !== id));
          setOpen(null);
          load();
        }}
      />
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  label,
  count,
  icon: Icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  icon: typeof Users;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] border px-4 py-2 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        active
          ? "border-brand bg-brand text-white hover:bg-brand-hover"
          : "border-line bg-white text-ink-muted hover:bg-surface-muted"
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
      <span className={active ? "text-white/80" : "text-ink-subtle"}>{count}</span>
    </button>
  );
}

function SignupDetail({
  signup,
  chefs,
  onClose,
  onPatch,
  onDeleted,
}: {
  signup: Signup | null;
  chefs: ChefLite[];
  onClose: () => void;
  onPatch: (id: string, values: Partial<Signup>) => Promise<boolean>;
  onDeleted: (signupId: string) => void;
}) {
  const deleteUserFn = useServerFn(adminDeleteUser);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notes, setNotes] = useState("");
  const [chefQuery, setChefQuery] = useState("");
  const [liveChefName, setLiveChefName] = useState("");
  const [askLive, setAskLive] = useState(false);
  const [goingLive, setGoingLive] = useState(false);

  useEffect(() => {
    setNotes(signup?.admin_notes ?? "");
    setChefQuery("");
    setLiveChefName(signup?.live_chef_name ?? "");
    setAskLive(false);
    setConfirmDelete(false);
  }, [signup?.id]);

  if (!signup) return null;
  const people = signup.adults + signup.big_kids + signup.little_kids;
  const filteredChefs = chefQuery.trim()
    ? chefs.filter((c) => `${c.name ?? ""} ${c.area ?? ""}`.toLowerCase().includes(chefQuery.toLowerCase()))
    : chefs.slice(0, 12);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[88vh] w-[calc(100%-1.5rem)] max-w-[460px] overflow-y-auto rounded-[12px] border-line bg-white p-6 font-ui shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-[17px] font-semibold text-ink">
            {signup.contact_name || "Unnamed household"}
          </DialogTitle>
        </DialogHeader>

        <div className="mt-2 text-[13.5px] text-ink">
          {signup.contact_phone && <Row k="Phone" v={signup.contact_phone} />}
          {signup.contact_address && <Row k="Address" v={signup.contact_address} />}
          {signup.cancel_requested_at && (
            <Row k="Cancelled" v={new Date(signup.cancel_requested_at).toLocaleString()} />
          )}
          <Row k="Household" v={`${people} people (${signup.adults} adults, ${signup.big_kids} big kids, ${signup.little_kids} little kids)`} />
          <Row k="Plates / day" v={String(signup.plates_per_day)} />
          <Row k="Duration" v={signup.duration_days === 15 ? "15 days" : "1 month"} />
          <Row k="Diet" v={signup.diet} />
          <Row k="Avoids" v={[...signup.avoid, signup.avoid_other].filter(Boolean).join(", ") || "—"} />
          <Row k="Breakfast" v={fmtTime(signup.breakfast_time)} />
          <Row k="Lunch" v={fmtTime(signup.lunch_time)} />
          <Row k="Dinner" v={fmtTime(signup.dinner_time)} />
          <Row k="Price" v={formatBDT(signup.price_total)} />
          <Row k="Came from" v={signup.source_referrer || "Direct / typed link"} />
          <Row k="Opened in" v={signup.source_platform || "—"} />
          {signup.source_utm && <Row k="Campaign" v={signup.source_utm} />}
          {signup.live_chef_name && <Row k="Live chef" v={signup.live_chef_name} />}
          <Row k="Signed up" v={new Date(signup.created_at).toLocaleString()} />
        </div>

        <div className="mt-5">
          <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
            <ChefHat className="h-3.5 w-3.5" /> Assign home chef
          </p>
          <Input
            value={chefQuery}
            onChange={(e) => setChefQuery(e.target.value)}
            placeholder="Search chefs by name or area"
            className="h-10 rounded-[8px] border-line text-[13.5px]"
          />
          <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto">
            {filteredChefs.map((c) => {
              const on = signup.assigned_chef_id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={async () => {
                    const ok = await onPatch(signup.id, {
                      assigned_chef_id: on ? null : c.id,
                      status: on ? "new" : "connected",
                    });
                    if (ok) toast.success(on ? "Chef unassigned" : `Connected to ${c.name ?? "chef"}`);
                  }}
                  className={`flex w-full items-center justify-between rounded-[8px] border px-3 py-2 text-left text-[13.5px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    on ? "border-brand bg-brand-tint font-medium" : "border-line hover:bg-surface-muted"
                  }`}
                >
                  <span className="truncate">
                    {c.name ?? "Chef"} <span className="text-ink-subtle">· {c.area ?? "Dhaka"}</span>
                  </span>
                  {on && <Check className="h-4 w-4 text-brand" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-subtle">Admin notes</p>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="rounded-[8px] border-line text-[13.5px]"
            placeholder="Anything worth remembering…"
          />
          <Button
            variant="outline"
            className="mt-2 h-10 w-full rounded-[8px] border-line text-[14px] font-medium"
            onClick={async () => {
              const ok = await onPatch(signup.id, { admin_notes: notes.trim() || null });
              if (ok) toast.success("Notes saved");
            }}
          >
            Save notes
          </Button>
        </div>

        {askLive && !signup.is_live && (
          <div className="mt-6 rounded-[10px] border border-line bg-surface-muted p-4">
            <p className="text-[12.5px] font-medium text-ink">Which home chef are they connected with?</p>
            <Input
              value={liveChefName}
              onChange={(e) => setLiveChefName(e.target.value)}
              placeholder="Chef name"
              autoFocus
              className="mt-2 h-10 rounded-[8px] border-line bg-white text-[13.5px]"
            />
            <div className="mt-2 flex gap-2">
              <Button
                disabled={!liveChefName.trim() || goingLive}
                onClick={async () => {
                  const name = liveChefName.trim();
                  setGoingLive(true);
                  const ok = await onPatch(signup.id, {
                    is_live: true,
                    status: "live",
                    live_chef_name: name,
                  });
                  if (ok) {
                    try {
                      await notifyPlanConnected({ data: { signupId: signup.id, chefName: name } });
                      toast.success(`Marked live · ${name} — customer notified`);
                    } catch {
                      toast.success("Marked live — but the notification failed to send");
                    }
                    setAskLive(false);
                  }
                  setGoingLive(false);
                }}
                className="h-10 flex-1 rounded-[8px] bg-brand text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-brand-hover"
              >
                {goingLive ? "Saving…" : "Confirm live"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setAskLive(false)}
                className="h-10 rounded-[8px] border-line text-[13.5px]"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <Button
          onClick={async () => {
            if (!signup.is_live) {
              setAskLive(true);
              return;
            }
            const ok = await onPatch(signup.id, { is_live: false, status: "connected" });
            if (ok) toast.success("Removed from live orders");
          }}
          className={`mt-6 h-11 w-full rounded-[8px] text-[14.5px] font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
            signup.is_live
              ? "bg-ink text-white hover:opacity-90"
              : "bg-brand text-white hover:bg-brand-hover"
          }`}
        >
          {signup.is_live ? "Remove from Live Orders" : "Mark as Live Order"}
        </Button>

        <div className="mt-6 border-t border-line pt-4">
          {confirmDelete ? (
            <div className="rounded-[10px] border border-red-200 bg-red-50 p-4">
              <p className="text-[12.5px] text-red-700">
                This permanently deletes this person&apos;s account and their data. They will have to sign up again.
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  disabled={deleting}
                  onClick={async () => {
                    setDeleting(true);
                    try {
                      await deleteUserFn({ data: { userId: signup.user_id } });
                      toast.success("User deleted");
                      onDeleted(signup.id);
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Could not delete user");
                    }
                    setDeleting(false);
                  }}
                  className="h-10 flex-1 rounded-[8px] bg-red-600 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-red-700"
                >
                  {deleting ? "Deleting…" : "Yes, delete user"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setConfirmDelete(false)}
                  className="h-10 rounded-[8px] border-line text-[13.5px]"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-full rounded-[8px] px-3 py-2 text-[13px] font-medium text-red-600 transition-colors duration-150 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
            >
              Delete user
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2">
      <span className="text-[12.5px] text-ink-subtle">{k}</span>
      <span className="text-right text-[13px] font-medium text-ink">{v}</span>
    </div>
  );
}
