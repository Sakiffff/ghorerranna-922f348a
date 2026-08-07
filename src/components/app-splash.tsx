import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import mascotLoading from "@/assets/mascot-loading.png.asset.json";

/**
 * Full-screen loading splash: just the mascot + a loading animation.
 * Rendered in a portal on <body> so no transformed/scrolled ancestor can
 * shift it — it's always dead-centre of the viewport.
 */
export function AppSplash() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const content = (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed left-0 top-0 z-[300] flex w-screen flex-col items-center justify-center overflow-hidden bg-background px-6"
      style={{ height: "100dvh" }}
    >
      <img
        src={mascotLoading.url}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
        className="h-56 w-auto max-w-[70vw] object-contain animate-float select-none pointer-events-none"
      />
      <div className="mt-8 flex items-center gap-2" aria-hidden="true">
        <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary" />
        <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary [animation-delay:140ms]" />
        <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary [animation-delay:280ms]" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );

  if (!mounted || typeof document === "undefined") return content;
  return createPortal(content, document.body);
}

export default AppSplash;

