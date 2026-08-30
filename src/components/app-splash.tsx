import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MorphLoader } from "@/components/branded-loader";

/**
 * Full-screen loading splash: minimal morphing-cube loader, centred in a
 * portal on <body> so no transformed/scrolled ancestor can shift it.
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
      <MorphLoader size={16} />
      <span className="sr-only">Loading</span>
    </div>
  );

  if (!mounted || typeof document === "undefined") return content;
  return createPortal(content, document.body);
}

export default AppSplash;
