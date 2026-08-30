import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  head: () => ({ meta: [{ title: "Confirming… — Ghorer Ranna" }] }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const ranRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    (async () => {
      try {
        try { sessionStorage.removeItem("gr_social_auth_attempt"); } catch { /* ignore */ }
        const url = new URL(window.location.href);
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const code = url.searchParams.get("code");
        const tokenHash = url.searchParams.get("token_hash") || hash.get("token_hash");
        const otpType = (url.searchParams.get("type") || hash.get("type") || "signup") as
          | "signup"
          | "magiclink"
          | "recovery"
          | "invite"
          | "email_change";
        const errDesc =
          url.searchParams.get("error_description") ||
          url.searchParams.get("error") ||
          hash.get("error_description") ||
          hash.get("error");

        const hasSession = async () => (await supabase.auth.getSession()).data.session ?? null;

        // Already signed in (e.g. link opened in the same browser that
        // already got the session) — just go home, never error out.
        let session = await hasSession();

        if (!session && tokenHash) {
          // Most reliable path: works in ANY browser, no PKCE verifier needed.
          await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
          session = await hasSession();
        }

        if (!session && code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            // Missing/mismatched PKCE verifier (link opened in another
            // browser or after clearing storage). Not a hard failure —
            // the email IS verified at this point, so send them to log in.
            navigate({ to: "/auth", replace: true });
            toast.success("Email verified! Please log in to continue.");
            return;
          }
          session = await hasSession();
        }

        if (!session) {
          // Implicit flow: tokens in URL hash — supabase-js parses them
          // automatically (detectSessionInUrl). Give it a moment to settle.
          for (let i = 0; i < 10 && !session; i++) {
            await new Promise((r) => setTimeout(r, 120));
            session = await hasSession();
          }
        }

        if (!session) {
          if (errDesc && /expired|invalid/i.test(errDesc)) {
            setError("This confirmation link has expired. Please log in or request a new one.");
            return;
          }
          navigate({ to: "/auth", replace: true });
          toast.success("Email verified! Please log in to continue.");
          return;
        }

        const data = { session };


        try { sessionStorage.removeItem("gr_guest"); } catch {}

        // If the user signed up via the "Become a chef" flow, their full
        // kitchen draft is stashed in localStorage. Publish it now so the
        // moment they verify their email they land on the app already
        // listed as a chef (and the referrer gets credit).
        try {
          const { loadPendingChef, submitPendingChef } = await import("@/lib/pending-chef");
          const pending = loadPendingChef();
          if (pending) {
            const result = await submitPendingChef(data.session.user.id, pending);
            if (result.ok) {
              toast.success("Your kitchen is live! 🎉", { description: `${result.dishCount} dish(es) published. Welcome to Ghorer Ranna.` });
            } else {
              toast.error("We couldn't publish your kitchen automatically", { description: result.error });
            }
          } else {
            toast.success("Email confirmed! Welcome to Ghorer Ranna 🍲");
          }
        } catch {
          toast.success("Email confirmed! Welcome to Ghorer Ranna 🍲");
        }

        // Clean the URL and go home
        window.history.replaceState({}, "", "/");
        navigate({ to: "/", replace: true });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong confirming your email.");
      }
    })();
  }, [navigate]);

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-mango/40 via-cream to-background px-4">
      <div className="max-w-sm text-center">
        <img src={logo} alt="Ghorer Ranna" className="mx-auto w-16 h-16 rounded-2xl object-contain shadow-md mb-4" />
        {error ? (
          <>
            <h1 className="font-display text-2xl font-bold text-cocoa">Couldn't confirm</h1>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <button
              onClick={() => navigate({ to: "/auth" })}
              className="mt-5 inline-flex items-center justify-center rounded-full bg-cocoa text-cream font-bold px-5 py-2.5"
            >
              Back to log in
            </button>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold text-cocoa">Confirming your email…</h1>
            <p className="mt-2 text-sm text-muted-foreground">One second while we log you in.</p>
          </>
        )}
      </div>
    </div>
  );
}
