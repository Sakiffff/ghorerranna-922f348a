import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { AppleSignInButton, GoogleSignInButton } from "@/components/social-auth-buttons";
import { EmailAuthForm } from "@/components/email-auth-forms";
import mascot from "@/assets/chef-mascot-pan.png.asset.json";

export function AuthPanel() {
  const [emailOpen, setEmailOpen] = useState(false);

  const showEmailFallback = (provider: "google" | "apple", reason?: string) => {
    setEmailOpen(true);
    toast.error(`${provider === "google" ? "Google" : "Apple"} sign-in isn't responding`, {
      description: reason
        ? `${reason} Please log in or sign up with your email instead.`
        : "Please log in or sign up with your email instead.",
      duration: 10000,
    });
    window.setTimeout(() => document.getElementById("ea-email")?.focus(), 100);
  };


  useEffect(() => {
    const recoverFailedSocialAttempt = () => {
      let provider: string | null = null;
      try {
        provider = sessionStorage.getItem("gr_social_auth_attempt");
        sessionStorage.removeItem("gr_social_auth_attempt");
      } catch { /* ignore */ }
      if (provider === "google" || provider === "apple") showEmailFallback(provider);
    };
    window.addEventListener("pageshow", recoverFailedSocialAttempt);
    recoverFailedSocialAttempt();
    return () => window.removeEventListener("pageshow", recoverFailedSocialAttempt);
  }, []);

  return (
    <div className="w-full max-w-sm">
      <img
        src={mascot.url}
        alt="GhorerRanna home chef mascot cooking an omelette"
        className="mx-auto h-40 w-auto object-contain sm:h-48"
      />

      <p className="mt-4 text-center text-[18px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
        Automate your meals, forever.
      </p>

      <div className="mt-6 space-y-3">
        <GoogleSignInButton onUnavailable={showEmailFallback} />
        <AppleSignInButton onUnavailable={showEmailFallback} />
      </div>

      <div className="mt-4">
        <button
          type="button"
          onClick={() => setEmailOpen((o) => !o)}
          aria-expanded={emailOpen}
          className="mx-auto flex items-center gap-1 rounded-[6px] px-2 py-1 text-[13px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Continue with email
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${emailOpen ? "rotate-180" : ""}`}
          />
        </button>
        {emailOpen && (
          <div className="mt-4 rounded-[10px] border border-line bg-white p-4">
            <EmailAuthForm />
          </div>
        )}
      </div>
    </div>
  );
}
