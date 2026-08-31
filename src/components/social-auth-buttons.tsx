import { useEffect, useRef, useState } from "react";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

function AppleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M16.37 12.78c.02 2.66 2.33 3.54 2.36 3.55-.02.06-.37 1.27-1.23 2.51-.74 1.08-1.51 2.15-2.73 2.17-1.19.02-1.58-.7-2.94-.7-1.37 0-1.79.68-2.92.72-1.17.05-2.06-1.15-2.81-2.22-1.63-2.35-2.88-6.65-1.2-9.55.83-1.44 2.32-2.35 3.94-2.38 1.15-.02 2.23.77 2.94.77.7 0 2.02-.95 3.4-.81.58.02 2.21.21 3.29 1.6-.09.06-1.95 1.13-1.93 3.38M14.13 3.9c.63-.75 1.05-1.8.94-2.85-.92.04-2.03.61-2.68 1.36-.58.66-1.09 1.73-.95 2.75 1.02.08 2.06-.51 2.69-1.26" />
    </svg>
  );
}

type SocialProvider = "google" | "apple";

type SocialButtonProps = {
  label?: string;
  onUnavailable?: (provider: SocialProvider, reason?: string) => void;
};

const SOCIAL_ATTEMPT_KEY = "gr_social_auth_attempt";
const BROKER_ORIGIN = "https://oauth.lovable.app";

/**
 * The managed sign-in handoff sends the browser to an external broker origin.
 * Some mobile networks / in-app webviews cannot reach it (ERR_CONNECTION_TIMED_OUT),
 * which used to leave the button stuck on "Connecting…" and then dump the user on a
 * browser error page. Probe it first so we can report the real problem instead.
 */
async function brokerReachable(timeoutMs = 4000): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    await fetch(`${BROKER_ORIGIN}/static/style.css`, {
      mode: "no-cors",
      cache: "no-store",
      signal: ctrl.signal,
    });
    clearTimeout(t);
    return true;
  } catch {
    return false;
  }
}

/**
 * Fallback that never touches the broker: ask Supabase Auth directly for the
 * provider authorization URL. This only works when the project has its own
 * OAuth client id/secret configured; otherwise Supabase answers
 * "Unsupported provider: missing OAuth secret", which we surface verbatim.
 */
async function directProviderSignIn(
  provider: SocialProvider,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        skipBrowserRedirect: true,
        queryParams: provider === "google" ? { prompt: "select_account" } : undefined,
      },
    });
    if (error) return { ok: false, message: error.message };
    if (!data?.url) return { ok: false, message: "No authorization URL returned." };
    window.location.assign(data.url);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

function useOAuth(provider: SocialProvider, onUnavailable?: (provider: SocialProvider, reason?: string) => void) {
  const [busy, setBusy] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    finishedRef.current = false;
    try { sessionStorage.setItem(SOCIAL_ATTEMPT_KEY, provider); } catch { /* ignore */ }

    const fail = (reason?: string) => {
      try { sessionStorage.removeItem(SOCIAL_ATTEMPT_KEY); } catch { /* ignore */ }
      finishedRef.current = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      setBusy(false);
      onUnavailable?.(provider, reason);
    };

    // If the managed provider handoff is blocked or unreachable, return the
    // user to the in-app email form instead of leaving them stuck.
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (finishedRef.current) return;
      fail("Sign-in provider did not respond in time.");
    }, 8000);

    try {
      // Preflight: if the broker origin is unreachable on this network, don't
      // navigate into a dead page — try the direct provider URL, then report.
      if (!(await brokerReachable())) {
        const direct = await directProviderSignIn(provider);
        if (direct.ok) { finishedRef.current = true; return; }
        fail(`Login service unreachable on this network (oauth.lovable.app). ${direct.message}`);
        return;
      }

      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth/callback`,
        extraParams: provider === "google" ? { prompt: "select_account" } : undefined,
      });

      if (result.error) {
        fail(result.error.message);
        return;
      }

      // Full-page redirect flow: the browser is navigating away.
      if (result.redirected) return;

      // Popup / web_message flow: the session is already set. Make sure the app
      // actually moves forward instead of sitting on "Connecting…".
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        fail("Signed in, but no session was returned.");
        return;
      }
      finishedRef.current = true;
      try { sessionStorage.removeItem(SOCIAL_ATTEMPT_KEY); } catch { /* ignore */ }
      if (timerRef.current) clearTimeout(timerRef.current);
      setBusy(false);
      window.location.assign("/");
    } catch (e) {
      fail(e instanceof Error ? e.message : String(e));
    }
  };
  return { busy, signIn };
}


export function GoogleSignInButton({ label = "Continue with Google", onUnavailable }: SocialButtonProps) {
  const { busy, signIn } = useOAuth("google", onUnavailable);
  return (
    <button
      type="button"
      onClick={signIn}
      disabled={busy}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-[8px] border border-line bg-white text-[15px] font-medium text-ink transition-colors duration-150 hover:bg-surface-muted active:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
    >
      <GoogleIcon className="h-5 w-5 shrink-0" />
      {busy ? "Connecting…" : label}
    </button>
  );
}

export function AppleSignInButton({ label = "Continue with Apple", onUnavailable }: SocialButtonProps) {
  const { busy, signIn } = useOAuth("apple", onUnavailable);
  return (
    <button
      type="button"
      onClick={signIn}
      disabled={busy}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-[8px] border border-ink bg-ink text-[15px] font-medium text-white transition-colors duration-150 hover:opacity-90 active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
    >
      <AppleIcon className="h-5 w-5 shrink-0" />
      {busy ? "Connecting…" : label}
    </button>
  );
}
