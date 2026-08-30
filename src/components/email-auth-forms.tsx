import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { sanitizeEmail, sanitizePassword } from "@/lib/auth-sanitize";
import { emailAccountStatus } from "@/lib/auth-status.functions";

const primaryBtn =
  "h-12 w-full rounded-[8px] bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover active:bg-brand-hover";

// Detects whether an account already exists for the given email (server-side,
// never sends an email).
async function accountStatus(email: string): Promise<{ exists: boolean; confirmed: boolean }> {
  if (!email) return { exists: false, confirmed: false };
  try {
    const res = await emailAccountStatus({ data: { email } });
    return { exists: Boolean(res?.exists), confirmed: Boolean(res?.confirmed) };
  } catch {
    return { exists: false, confirmed: false };
  }
}

function isRateLimited(message?: string | null) {
  const m = (message ?? "").toLowerCase();
  return m.includes("rate limit") || m.includes("too many requests") || m.includes("429");
}

async function resendConfirmation(email: string) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) {
    toast.error(
      isRateLimited(error.message)
        ? "Too many emails requested — please wait a minute and try again."
        : error.message,
    );
    return;
  }
  toast.success("Confirmation email sent again", {
    description: `Check the inbox for ${email} (also look in Spam/Promotions).`,
    duration: 9000,
  });
}

/**
 * One compact email form that both signs in and signs up — it stores the same
 * data in the same place as the old two-tab screen did.
 */
export function EmailAuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = sanitizeEmail(email);
    const cleanPassword = sanitizePassword(password);
    if (cleanPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setBusy(true);

    const { exists, confirmed } = await accountStatus(cleanEmail);

    // ---- Log in ----
    if (exists) {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });
      setBusy(false);
      if (!error) {
        toast.success("Welcome back 🍲");
        return;
      }
      if (!confirmed || (error.message ?? "").toLowerCase().includes("not confirmed")) {
        setSentTo(cleanEmail);
        toast.error("Please confirm your email first", {
          description: "Click the confirmation link we emailed you, or resend it.",
          action: { label: "Resend email", onClick: () => void resendConfirmation(cleanEmail) },
          duration: 12000,
        });
        return;
      }
      if (isRateLimited(error.message)) {
        toast.error("Too many attempts right now", { description: "Please wait a minute and try again." });
        return;
      }
      toast.error("That password doesn't match this email", {
        description: 'Tap "Forgot password?" to reset it.',
        action: { label: "Reset password", onClick: () => setForgotOpen(true) },
        duration: 10000,
      });
      return;
    }

    // No account yet — if they were trying to log in, point them to sign up.
    if (mode === "login") {
      setBusy(false);
      setMode("signup");
      toast.error("No account with that email", {
        description: "Create one below — it only takes a second.",
      });
      return;
    }

    // ---- Create account ----
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: cleanPassword,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { display_name: name.trim() },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(
        isRateLimited(error.message)
          ? "We're sending too many emails right now — please wait a minute and try again."
          : error.message,
      );
      return;
    }
    if (data?.session) {
      toast.success("Account created — you're in 🍲");
      return;
    }
    setSentTo(cleanEmail);
    toast.success("Account created! Check your email to confirm.", {
      description: `We emailed a confirmation link to ${cleanEmail}. Check Spam/Promotions too.`,
      duration: 14000,
    });
  };

  if (sentTo) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-[15px] font-semibold text-ink">Verify your email</p>
        <p className="text-[13px] leading-[1.5] text-ink-muted">
          We sent a confirmation link to <span className="font-medium text-ink">{sentTo}</span>. Open it
          to finish signing in — check Spam/Promotions too.
        </p>
        <Button type="button" onClick={() => void resendConfirmation(sentTo)} className={primaryBtn}>
          Resend email
        </Button>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mx-auto block text-[12px] font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Use a different email
        </button>
      </div>
    );
  }


  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-[8px] bg-surface-muted p-1">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`h-9 rounded-[6px] text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              mode === m ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"
            }`}
          >
            {m === "login" ? "Log in" : "Sign up"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-3">
        {mode === "signup" && (
          <div className="space-y-1.5">
            <Label htmlFor="ea-name" className="text-[13px] font-medium text-ink">
              Your name
            </Label>
            <Input
              id="ea-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rafiq Ahmed"
              className="h-11 rounded-[8px]"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="ea-email" className="text-[13px] font-medium text-ink">
            Email
          </Label>
          <Input
            id="ea-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11 rounded-[8px]"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="ea-password" className="text-[13px] font-medium text-ink">
              Password
            </Label>
            {mode === "login" && (
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-[12px] font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
              >
                Forgot password?
              </button>
            )}
          </div>
          <Input
            id="ea-password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="h-11 rounded-[8px]"
          />
        </div>
        <Button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </Button>

      </form>
      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} initialEmail={sanitizeEmail(email)} />
    </>
  );
}

export function ForgotPasswordDialog({
  open,
  onOpenChange,
  initialEmail,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialEmail: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      setSent(false);
    }
  }, [open, initialEmail]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = sanitizeEmail(email);
    if (!cleanEmail) {
      toast.error("Please enter your email");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      toast.error(
        isRateLimited(error.message)
          ? "Too many reset emails requested — please wait a minute and try again."
          : error.message,
      );
      return;
    }
    setSent(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[17px] font-semibold">Reset your password</DialogTitle>
          <DialogDescription className="text-[14px]">
            We'll email you a link to set a new password.
          </DialogDescription>
        </DialogHeader>
        {sent ? (
          <div className="space-y-3 py-1">
            <p className="text-[14px] text-ink">
              We sent a reset link to <span className="font-medium">{sanitizeEmail(email)}</span>.
            </p>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)} className={primaryBtn}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="fp-email" className="text-[13px] font-medium text-ink">
                Email
              </Label>
              <Input
                id="fp-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 rounded-[8px]"
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={busy} className={primaryBtn}>
                {busy ? "Sending…" : "Send reset link"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
