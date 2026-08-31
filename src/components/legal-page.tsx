import { Link } from "@tanstack/react-router";
import logo from "@/assets/logo.png";

/**
 * Shared shell for the public policy pages (/privacy, /terms).
 * Uses the same minimal design language as the sign-in and plan screens:
 * white background, system UI type, ink text, thin lines, brand orange links.
 */
export function LegalPage({
  eyebrow,
  title,
  intro,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white font-ui text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="" className="h-7 w-7 rounded-[6px] object-contain" />
            <span className="text-[15px] font-semibold text-ink">GhorerRanna</span>
          </Link>
          <Link
            to="/"
            className="rounded-[6px] px-2 py-1 text-[13px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-16 pt-10">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">{eyebrow}</p>
        <h1 className="mt-2 text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[34px]">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-[1.6] text-ink-muted">{intro}</p>
        <p className="mt-3 text-[13px] text-ink-subtle">{updated}</p>

        <div className="mt-8 space-y-8">{children}</div>
      </main>

      <LegalFooter />
    </div>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line pt-6 first:border-0 first:pt-0">
      <h2 className="text-[17px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink sm:text-[19px]">
        {title}
      </h2>
      <div className="mt-2 space-y-3 text-[15px] leading-[1.65] text-ink-muted [&_a]:font-medium [&_a]:text-brand [&_a:hover]:underline [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export function LegalFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-5 py-6 text-[13px] text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} GhorerRanna</span>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            to="/privacy"
            className="rounded-[6px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            className="rounded-[6px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Terms of Service
          </Link>
          <a
            href="mailto:hello@ghorerranna.com"
            className="rounded-[6px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            hello@ghorerranna.com
          </a>
        </nav>
      </div>
    </footer>
  );
}
