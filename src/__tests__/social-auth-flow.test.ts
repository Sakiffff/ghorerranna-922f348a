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
    expect(socialButtons).toContain('useOAuth("google")');
    expect(socialButtons).toContain('useOAuth("apple")');
    expect(lovableClient).toContain("lovableAuth.signInWithOAuth(provider");
    expect(lovableClient).toContain("supabase.auth.setSession(result.tokens)");
  });

  it("cannot leave the sign-in control permanently busy", () => {
    expect(socialButtons).toContain("setTimeout(() => setBusy(false), 20000)");
    expect(socialButtons).toContain("if (result.error)");
    expect(socialButtons).toContain("if (!data.session)");
  });
});