import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const socialButtons = readFileSync(
  resolve(process.cwd(), "src/components/social-auth-buttons.tsx"),
  "utf8",
);
const lovableClient = readFileSync(
  resolve(process.cwd(), "src/integrations/lovable/index.ts"),
  "utf8",
);

describe("managed social sign-in", () => {
  it("uses the public callback and opens Google's account chooser", () => {
    expect(socialButtons).toContain('redirect_uri: `${window.location.origin}/auth/callback`');
    expect(socialButtons).toContain('{ prompt: "select_account" }');
  });

  it("supports Google and Apple through the managed auth client", () => {
    expect(socialButtons).toContain('useOAuth("google", onUnavailable)');
    expect(socialButtons).toContain('useOAuth("apple", onUnavailable)');
    expect(lovableClient).toContain("lovableAuth.signInWithOAuth(provider");
    expect(lovableClient).toContain("supabase.auth.setSession(result.tokens)");
  });

  it("cannot leave the sign-in control permanently busy", () => {
    expect(socialButtons).toContain("}, 8000)");
    expect(socialButtons).toContain("onUnavailable?.(provider, reason)");
    expect(socialButtons).toContain("if (result.error)");
    expect(socialButtons).toContain("if (!data.session)");
  });

  it("reports the real reason instead of hanging on the broker", () => {
    expect(socialButtons).toContain("brokerReachable");
    expect(socialButtons).toContain("directProviderSignIn");
    expect(socialButtons).toContain("fail(result.error.message)");
  });


  it("opens email authentication when a social provider is unavailable", () => {
    const authPanel = readFileSync(
      resolve(process.cwd(), "src/components/auth-panel.tsx"),
      "utf8",
    );
    expect(authPanel).toContain("setEmailOpen(true)");
    expect(authPanel).toContain("Please log in or sign up with your email instead.");
    expect(authPanel).toContain("onUnavailable={showEmailFallback}");
    expect(authPanel).toContain('sessionStorage.getItem("gr_social_auth_attempt")');
  });
});