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
      <div className="grid min-h-screen place-items-center bg-white p-6 text-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-neutral-900">Not authorized</h1>
          <p className="mt-2 text-[13px] text-neutral-500">This area is for GhorerRanna admins only.</p>
          <Link to="/" className="mt-5 inline-block">
            <Button variant="outline" className="rounded-xl">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const liveCount = rows.filter((r) => r.is_live).length;

  return (
    <div className="min-h-screen bg-white pb-24">
      <header className="sticky top-0 z-20 border-b border-neutral-100 bg-white/95 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <h1 className="font-display text-[19px] font-bold text-neutral-900">GhorerRanna admin</h1>
          <Link to="/" className="text-[12px] font-semibold text-neutral-400">
            App
          </Link>
        </div>
        <div className="mx-auto mt-3 flex max-w-3xl gap-2">
          <TabBtn active={tab === "signups"} onClick={() => setTab("signups")} icon={Users} label="Sign Ups" count={rows.length} />
          <TabBtn active={tab === "live"} onClick={() => setTab("live")} icon={Radio} label="Live Orders" count={liveCount} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 py-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone or chef"
            className="h-11 rounded-2xl border-neutral-200 pl-9 text-[14px]"
          />
        </div>

        {busy ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading…</p>
        ) : list.length === 0 ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">
            {tab === "live" ? "No live orders yet." : "No sign ups yet."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {list.map((r) => {
              const people = r.adults + r.big_kids + r.little_kids;
              return (
                <button
                  key={r.id}
                  onClick={() => setOpen(r)}
                  className="w-full rounded-2xl border border-neutral-200 p-4 text-left transition-colors hover:border-[#F09602]/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15.5px] font-bold text-neutral-900">
                        {r.contact_name || "Unnamed household"}
                      </p>
                      <p className="mt-0.5 text-[13px] text-neutral-600">
                        {people} people · {r.plates_per_day} plates/day
                      </p>
                      <p className="text-[13px] text-neutral-600">
                        {r.duration_days === 15 ? "15 days" : "1 month"} · {r.diet} diet ·{" "}
                        {formatBDT(r.price_total)}
                      </p>
                      {(r.avoid.length > 0 || r.avoid_other) && (
                        <p className="mt-0.5 text-[12.5px] text-neutral-500">
                          Avoids: {[...r.avoid, r.avoid_other].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <p className="mt-1 text-[12.5px] text-neutral-500">
                        Breakfast {fmtTime(r.breakfast_time)} · Lunch {fmtTime(r.lunch_time)} · Dinner{" "}
                        {fmtTime(r.dinner_time)}
                      </p>
                    </div>
                    <div className="shrink-0 space-y-1 text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase ${
                          r.is_live
                            ? "bg-emerald-50 text-emerald-700"
                            : r.assigned_chef_id
                              ? "bg-[#F09602]/10 text-[#a86a02]"
                              : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {r.is_live ? "Live" : r.assigned_chef_id ? "Connected" : "New"}
                      </span>
                      {r.assigned_chef_id && (
                        <p className="text-[11.5px] text-neutral-500">{chefName(r.assigned_chef_id) ?? "Chef"}</p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-12 flex justify-end gap-4 text-[11.5px] text-neutral-400">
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
      className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-[13.5px] font-bold transition-colors ${
        active ? "bg-[#F09602] text-white" : "bg-neutral-100 text-neutral-600"
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
      <span className={active ? "text-white/80" : "text-neutral-400"}>{count}</span>
    </button>
  );
}

function SignupDetail({
  signup,
  chefs,
  onClose,
  onPatch,
}: {
  signup: Signup | null;
  chefs: ChefLite[];
  onClose: () => void;
  onPatch: (id: string, values: Partial<Signup>) => Promise<boolean>;
}) {
  const [notes, setNotes] = useState("");
  const [chefQuery, setChefQuery] = useState("");

  useEffect(() => {
    setNotes(signup?.admin_notes ?? "");
    setChefQuery("");
  }, [signup?.id]);

  if (!signup) return null;
  const people = signup.adults + signup.big_kids + signup.little_kids;
  const filteredChefs = chefQuery.trim()
    ? chefs.filter((c) => `${c.name ?? ""} ${c.area ?? ""}`.toLowerCase().includes(chefQuery.toLowerCase()))
    : chefs.slice(0, 12);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[88vh] w-[calc(100%-1.5rem)] max-w-[460px] overflow-y-auto rounded-3xl bg-white p-5">
        <DialogHeader>
          <DialogTitle className="font-display text-[20px] text-neutral-900">
            {signup.contact_name || "Unnamed household"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-1.5 text-[13.5px] text-neutral-700">
          {signup.contact_phone && <Row k="Phone" v={signup.contact_phone} />}
          <Row k="Household" v={`${people} people (${signup.adults} adults, ${signup.big_kids} big kids, ${signup.little_kids} little kids)`} />
          <Row k="Plates / day" v={String(signup.plates_per_day)} />
          <Row k="Duration" v={signup.duration_days === 15 ? "15 days" : "1 month"} />
          <Row k="Diet" v={signup.diet} />
          <Row k="Avoids" v={[...signup.avoid, signup.avoid_other].filter(Boolean).join(", ") || "—"} />
          <Row k="Breakfast" v={fmtTime(signup.breakfast_time)} />
          <Row k="Lunch" v={fmtTime(signup.lunch_time)} />
          <Row k="Dinner" v={fmtTime(signup.dinner_time)} />
          <Row k="Price" v={formatBDT(signup.price_total)} />
          <Row k="Signed up" v={new Date(signup.created_at).toLocaleString()} />
        </div>

        <div className="mt-5">
          <p className="mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-neutral-500">
            <ChefHat className="h-3.5 w-3.5" /> Assign home chef
          </p>
          <Input
            value={chefQuery}
            onChange={(e) => setChefQuery(e.target.value)}
            placeholder="Search chefs by name or area"
            className="h-11 rounded-2xl border-neutral-200 text-[13.5px]"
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
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-[13.5px] ${
                    on ? "border-[#F09602] bg-[#F09602]/[0.07] font-bold" : "border-neutral-200"
                  }`}
                >
                  <span className="truncate">
                    {c.name ?? "Chef"} <span className="text-neutral-400">· {c.area ?? "Dhaka"}</span>
                  </span>
                  {on && <Check className="h-4 w-4 text-[#F09602]" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-neutral-500">Admin notes</p>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="rounded-2xl border-neutral-200 text-[13.5px]"
            placeholder="Anything worth remembering…"
          />
          <Button
            variant="outline"
            className="mt-2 h-10 w-full rounded-xl"
            onClick={async () => {
              const ok = await onPatch(signup.id, { admin_notes: notes.trim() || null });
              if (ok) toast.success("Notes saved");
            }}
          >
            Save notes
          </Button>
        </div>

        <Button
          onClick={async () => {
            const next = !signup.is_live;
            const ok = await onPatch(signup.id, { is_live: next, status: next ? "live" : "connected" });
            if (ok) toast.success(next ? "Marked as live" : "Removed from live orders");
          }}
          className={`mt-4 h-12 w-full rounded-2xl text-[15px] font-bold ${
            signup.is_live ? "bg-neutral-800 text-white hover:bg-neutral-700" : "bg-[#F09602] text-white hover:bg-[#d98701]"
          }`}
        >
          {signup.is_live ? "Remove from Live Orders" : "Mark as Live Order"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-neutral-100 py-1.5">
      <span className="text-[12.5px] text-neutral-400">{k}</span>
      <span className="text-right font-semibold text-neutral-800">{v}</span>
    </div>
  );
}
