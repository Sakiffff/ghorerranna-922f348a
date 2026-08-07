import mascotLoading from "@/assets/mascot-loading.png.asset.json";

/**
 * Full-screen loading splash: just the mascot + a loading animation.
 * Shown while the app boots / recovers, and removed the moment it's ready.
 */
export function AppSplash() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[300] flex flex-col items-center justify-center bg-background px-6"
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
}

export default AppSplash;
