import { Link } from "@tanstack/react-router";
import { BackButton } from "@/components/back-button";
import logo from "@/assets/logo.png";

/**
 * Legacy marketplace header/hero/section primitives, kept for the older
 * marketplace-era pages (e.g. /faq). New pages use LegalPage instead.
 */
export function LegalHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-cocoa/10 bg-cream/85 backdrop-blur-xl py-3">
      <div className="max-w-7xl mx-auto px-5 flex items-center justify-between gap-3">
        <Link to="/" className="group flex items-center gap-2.5">
          <div className="relative">
            <div className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-br from-mango to-turmeric blur-md opacity-60 group-hover:opacity-90 transition-opacity" />
            <img
              src={logo}
              alt="Ghorer Ranna"
              className="h-9 w-9 rounded-2xl object-contain bg-cream p-0.5 ring-1 ring-cocoa/10 group-hover:rotate-[-6deg] transition-transform"
            />
          </div>
          <div className="leading-tight">
            <div className="font-display font-black text-cocoa tracking-tight text-[15px]">Ghorer Ranna</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-cocoa/55 font-bold">Home-cooked · Dhaka</div>
          </div>
        </Link>
        <BackButton to="/" label="Back to home" />
      </div>
    </header>
  );
}

export function LegalHero({
  eyebrow,
  Icon,
  title,
  subtitle,
  updated,
}: {
  eyebrow: string;
  Icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  updated?: string;
}) {
  return (
    <section className="relative overflow-hidden isolate bg-gradient-to-br from-mango via-turmeric/80 to-mango">
      <div className="absolute inset-0 opacity-50 pointer-events-none [background:radial-gradient(circle_at_15%_20%,oklch(0.97_0.02_85)_0%,transparent_55%),radial-gradient(circle_at_85%_80%,oklch(0.62_0.13_145/0.35)_0%,transparent_55%)]" />
      <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-cream/40 blur-3xl animate-float pointer-events-none" />

      <div className="relative max-w-3xl mx-auto px-5 pt-12 pb-20 text-cocoa animate-fade-in">
        <div className="inline-flex items-center gap-2 rounded-full bg-cocoa text-cream px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] shadow-lg">
          <Icon className="w-3.5 h-3.5 text-mango" />
          {eyebrow}
        </div>
        <h1 className="mt-5 font-display font-black tracking-tight text-3xl sm:text-5xl lg:text-6xl leading-[1.05]">
          {title}
        </h1>
        <p className="mt-4 text-sm sm:text-lg text-cocoa/80 max-w-xl font-medium">{subtitle}</p>
        {updated && (
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-cocoa/60">{updated}</p>
        )}
      </div>
    </section>
  );
}

export function Section({
  title,
  children,
  Icon,
  delay = 0,
}: {
  title: string;
  children: React.ReactNode;
  Icon?: React.ComponentType<{ className?: string }>;
  delay?: number;
}) {
  return (
    <section
      className="group bg-background rounded-3xl border border-cocoa/10 p-5 sm:p-6 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-turmeric/40 transition-all animate-fade-in"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-4">
        {Icon && (
          <div className="shrink-0 w-11 h-11 grid place-items-center rounded-2xl bg-gradient-to-br from-mango to-turmeric text-cocoa shadow-md group-hover:scale-110 group-hover:rotate-[-6deg] transition-transform">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="font-display font-black text-lg sm:text-xl text-cocoa">{title}</h2>
          <div className="mt-1.5 text-sm sm:text-[15px] text-muted-foreground leading-relaxed">{children}</div>
        </div>
      </div>
    </section>
  );
}
