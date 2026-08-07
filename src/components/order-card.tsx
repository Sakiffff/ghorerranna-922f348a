import type { ReactNode } from "react";

/** Unified visual language for every card on the Orders page.
 *  Matches the homepage vibe: cream surfaces, turmeric accents, bold display type. */

export type OrderTone = "live" | "good" | "warn" | "bad" | "muted";

const TONE_PILL: Record<OrderTone, string> = {
  live: "bg-primary/15 text-primary border-primary/30",
  good: "bg-leaf/15 text-leaf border-leaf/30",
  warn: "bg-turmeric/25 text-cocoa border-turmeric/50",
  bad: "bg-destructive/10 text-destructive border-destructive/25",
  muted: "bg-cocoa/8 text-cocoa/70 border-cocoa/15",
};

const TONE_RAIL: Record<OrderTone, string> = {
  live: "bg-primary",
  good: "bg-leaf",
  warn: "bg-turmeric",
  bad: "bg-destructive",
  muted: "bg-cocoa/25",
};

export function OrderStatusPill({
  tone,
  children,
  ...rest
}: { tone: OrderTone; children: ReactNode } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...rest}
      className={`shrink-0 inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.12em] px-2.5 py-1 rounded-full border ${TONE_PILL[tone]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${TONE_RAIL[tone]}`} />
      {children}
    </span>
  );
}

/** Section heading used above each group of orders. */
export function OrderSectionHeading({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span className="grid place-items-center w-6 h-6 rounded-lg bg-turmeric/25 text-cocoa">{icon}</span>
      <h2 className="font-display font-black text-[15px] tracking-tight text-cocoa">{title}</h2>
      <span className="flex-1 h-px bg-cocoa/10" />
    </div>
  );
}

/** The one card shell every order type uses. */
export function OrderCard({
  tone = "muted",
  code,
  title,
  subtitle,
  status,
  aside,
  children,
  footer,
  onClick,
  testId,
}: {
  tone?: OrderTone;
  code?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  status?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onClick?: () => void;
  testId?: string;
}) {
  const clickable = !!onClick;
  return (
    <article
      data-testid={testId}
      onClick={onClick}
      className={`relative overflow-hidden rounded-3xl border border-cocoa/10 bg-cream shadow-[0_2px_10px_-6px_rgba(60,32,10,0.25)] ${
        clickable ? "cursor-pointer active:scale-[0.995] transition-transform" : ""
      }`}
    >
      <span className={`absolute left-0 top-0 h-full w-1 ${TONE_RAIL[tone]}`} aria-hidden />
      <div className="pl-5 pr-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {code && (
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-cocoa/45">{code}</div>
            )}
            <h3 className="font-display font-black text-[17px] leading-tight text-cocoa truncate">{title}</h3>
            {subtitle && <div className="mt-0.5 text-xs text-cocoa/60 truncate">{subtitle}</div>}
          </div>
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            {status}
            {aside}
          </div>
        </div>
        {children && <div className="mt-3">{children}</div>}
        {footer && <div className="mt-3.5 flex items-center gap-2 flex-wrap">{footer}</div>}
      </div>
    </article>
  );
}

/** Inner surface for bills, timelines, item lists. */
export function OrderPanel({
  children,
  testId,
  className = "",
}: {
  children: ReactNode;
  testId?: string;
  className?: string;
}) {
  return (
    <div
      data-testid={testId}
      className={`rounded-2xl bg-background/70 border border-cocoa/10 px-3.5 py-3 ${className}`}
    >
      {children}
    </div>
  );
}

const ACTION_BASE =
  "inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full text-[13px] font-bold transition-colors disabled:opacity-60 disabled:pointer-events-none";

export const orderActionClass = {
  primary: `${ACTION_BASE} bg-cocoa text-cream hover:bg-cocoa/90`,
  accent: `${ACTION_BASE} bg-gradient-to-r from-turmeric to-mango text-cocoa hover:opacity-90`,
  success: `${ACTION_BASE} bg-leaf text-cream hover:bg-leaf/90`,
  ghost: `${ACTION_BASE} bg-background border border-cocoa/15 text-cocoa hover:bg-cocoa/5`,
  danger: `${ACTION_BASE} bg-background border border-destructive/30 text-destructive hover:bg-destructive/10`,
};

export function OrderMeta({ children }: { children: ReactNode }) {
  return <span className="text-[11px] text-cocoa/50 font-medium">{children}</span>;
}
