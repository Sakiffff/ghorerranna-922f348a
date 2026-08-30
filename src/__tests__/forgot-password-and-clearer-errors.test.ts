import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

const authSrc = readFileSync(join(process.cwd(), "src/routes/auth.tsx"), "utf8") + readFileSync(join(process.cwd(), "src/components/email-auth-forms.tsx"), "utf8");
const resetSrc = readFileSync(join(process.cwd(), "src/routes/reset-password.tsx"), "utf8");

describe("Forgot password flow", () => {
  it("the sign-in screen exposes a Forgot password? trigger", () => {
    expect(authSrc).toMatch(/Forgot password\?/);
    expect(authSrc).toMatch(/setForgotOpen\(true\)/);
  });

  it("the forgot-password dialog calls resetPasswordForEmail with the /reset-password redirect", () => {
    expect(authSrc).toMatch(/supabase\.auth\.resetPasswordForEmail\(/);
    expect(authSrc).toMatch(/redirectTo:\s*`\$\{window\.location\.origin\}\/reset-password`/);
  });

  it("the dialog sanitizes the email before sending the reset link", () => {
    // Critical regression guard — earlier login bugs came from raw inputs.
    expect(authSrc).toMatch(/resetPasswordForEmail\(\s*cleanEmail/);
  });
});

describe("/reset-password page", () => {
  it("exists as a dedicated route at /reset-password", () => {
    expect(resetSrc).toContain('createFileRoute("/reset-password")');
  });

  it("calls supabase.auth.updateUser({ password }) to set the new password", () => {
    expect(resetSrc).toMatch(/supabase\.auth\.updateUser\(\{\s*password:\s*newPwd\s*\}\)/);
  });

  it("requires a recovery / signed-in session before allowing the update", () => {
    expect(resetSrc).toContain("PASSWORD_RECOVERY");
    expect(resetSrc).toMatch(/hasRecovery/);
    // The submit button must be disabled when no recovery session exists,
    // otherwise updateUser would silently fail.
    expect(resetSrc).toMatch(/disabled=\{busy \|\| !hasRecovery\}/);
  });

  it("requires the two password fields to match", () => {
    expect(resetSrc).toMatch(/newPwd !== newConfirm/);
  });

  it("redirects home after a successful reset (user is logged in)", () => {
    expect(resetSrc).toMatch(/navigate\(\{\s*to:\s*"\/"\s*\}\)/);
  });
});

describe("Signup gives exact, non-vague error messages", () => {
  it("does NOT show the old vague \"either/or\" copy on signin failure", () => {
    expect(authSrc).not.toMatch(/Either your email\/password is incorrect — or you don't have an account yet/);
  });

  it("checks whether the account exists before deciding sign-in vs sign-up", () => {
    expect(authSrc).toMatch(/accountStatus\(cleanEmail\)/);
    expect(authSrc).toMatch(/if \(exists\)/);
  });

  it("signs an existing user in with the typed password instead of bouncing them", () => {
    expect(authSrc).toMatch(/signInWithPassword/);
    expect(authSrc).toMatch(/Welcome back/);
  });

  it("if the email exists but the password doesn't match, it tells the user exactly that", () => {
    expect(authSrc).toMatch(/That password doesn't match this email/);
    expect(authSrc).toMatch(/label:\s*"Reset password"/);
  });

  it("if the existing account isn't confirmed, the message says so explicitly", () => {
    expect(authSrc).toMatch(/Please confirm your email first/);
  });
});

describe("Signin disambiguates 'no account' vs 'wrong password'", () => {
  it("after checking status, it creates the account when none exists", () => {
    expect(authSrc).toMatch(/accountStatus\(cleanEmail\)/);
    expect(authSrc).toMatch(/supabase\.auth\.signUp/);
  });


  it("says exactly 'That password doesn't match this email' when the account does exist", () => {
    expect(authSrc).toMatch(/That password doesn't match this email/);
    expect(authSrc).toMatch(/Forgot password\?/);
  });
});
