import { useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useCartOptional } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { startNavLoader } from "@/lib/nav-loader";

export function GlobalTabBar() {
  const navigate = useNavigate();
  const loc = useLocation();
  const { user, loading: authLoading } = useAuth();
  const cartCount = useCartOptional()?.cartCount ?? 0;
  const [, setUnread] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [accountBadge, setAccountBadge] = useState(0);
  const [pendingAuthPath, setPendingAuthPath] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setUnread(0);
      setOrdersCount(0);
      setAccountBadge(0);
      return;
    }
    let active = true;
    const refresh = async () => {
      const seenKey = `ghorer:contact-seen:${user.id}`;
      let lastSeen = 0;
      try { lastSeen = Number(localStorage.getItem(seenKey) || 0); } catch { /* ignore */ }
      const sinceIso = new Date(lastSeen || 0).toISOString();
      const [{ count: u }, { data: activeGroups }, { data: myChefs }] = await Promise.all([
        supabase
          .from("disputes")
          .select("id", { count: "exact", head: true })
          .eq("customer_id", user.id)
          .not("admin_replied_at", "is", null)
          .gt("admin_replied_at", sinceIso),
        supabase.from("order_groups").select("order_id, orders!inner(customer_id)").eq("orders.customer_id", user.id).neq("status", "Delivered"),
        supabase.from("chefs").select("id").eq("user_id", user.id),
      ]);
      const chefIds = (myChefs ?? []).map((c: { id: string }) => c.id);
      let chefPending = 0;
      if (chefIds.length > 0) {
        const [{ count: gCount }, { count: pCount }] = await Promise.all([
          supabase.from("order_groups").select("id", { count: "exact", head: true }).in("chef_id", chefIds).neq("status", "Delivered"),
          supabase.from("daily_meal_orders").select("id", { count: "exact", head: true }).in("chef_id", chefIds).eq("status", "pending"),
        ]);
        chefPending = (gCount ?? 0) + (pCount ?? 0);
      }
      if (active) {
        const unreadReplies = u ?? 0;
        setUnread(unreadReplies);
        const uniq = new Set((activeGroups ?? []).map((g: { order_id: string }) => g.order_id));
        setOrdersCount(uniq.size);
        setAccountBadge(unreadReplies + chefPending);
      }
    };
    refresh();
    const onSeen = () => refresh();
    window.addEventListener("ghorer:contact-seen", onSeen);
    const ch = supabase
      .channel(`account-badge-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_groups" }, () => refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "daily_meal_orders" }, () => refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "disputes", filter: `customer_id=eq.${user.id}` }, () => refresh())
      .subscribe();
    return () => { active = false; window.removeEventListener("ghorer:contact-seen", onSeen); supabase.removeChannel(ch); };
  }, [user?.id, loc.pathname]);


  // Every hook must run before the early return below, otherwise React sees a
  // different hook count on routes where the bar is hidden and crashes with
  // "Rendered more hooks than during the previous render".
  useEffect(() => {
    if (!pendingAuthPath || authLoading) return;
    const target = pendingAuthPath;
    setPendingAuthPath(null);
    navigate({ to: user ? target : "/auth" });
  }, [pendingAuthPath, authLoading, user, navigate]);

  // Hide on auth & admin & rider routes
  // The new product (landing, meal setup, plan status, chef directory) has no
  // marketplace tab bar — it only belongs to the legacy experience.
  const hidden =
    loc.pathname === "/" ||
    ["/auth", "/admin", "/old-admin", "/setup", "/plan", "/chefs", "/rider", "/chef", "/checkout", "/privacy", "/terms"].some((p) =>
      loc.pathname.startsWith(p),
    );
  if (hidden) return null;

  const path = loc.pathname;
  const isCart = path.startsWith("/cart");
  const active: "home" | "offers" | "catering" | "orders" | "account" | "cart" | null =
    path.startsWith("/offers") ? "offers"
    : path.startsWith("/catering") ? "catering"
    : path.startsWith("/orders") ? "orders"
    : path.startsWith("/account") ? "account"
    : isCart ? "cart"
    : path.startsWith("/old-home") ? "home"
    : null;

  const requireAuth = (target: string) => {
    if (authLoading) {
      setPendingAuthPath(target);
      startNavLoader(target);
      return false;
    }
    if (!user) {
      navigate({ to: "/auth" });
      return false;
    }
    return true;
  };

  // Always read the live pathname at tap time — the closure's `loc` can lag a
  // frame behind during tab transitions, which made the first tap a no-op.
  const currentPath = () =>
    typeof window !== "undefined" ? window.location.pathname : loc.pathname;

  const go = (to: string) => {
    if (currentPath() === to) return;
    // Jump to top instantly before the route swaps so scroll restoration
    // can't animate/lurch the outgoing page while the new tab mounts.
    window.scrollTo({ top: 0, behavior: "auto" });
    navigate({ to, resetScroll: true });
  };

  return (
    <MobileTabBar
      active={active}
      cartCount={cartCount}
      ordersBadge={user ? ordersCount : 0}
      unreadCount={user ? accountBadge : 0}

      onHome={() => {
        if (currentPath() === "/old-home") {
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        go("/old-home");
        // Override TanStack scrollRestoration so Home always lands at the top.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: "auto" });
          });
        });
      }}
      onOffers={() => go("/offers")}
      onCatering={() => go("/catering")}
      onCart={() => go("/cart")}
      onOrders={() => requireAuth("/orders") && go("/orders")}
      onAccount={() => requireAuth("/account") && go("/account")}
    />
  );
}
