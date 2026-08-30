import logo from "@/assets/logo.png";

export function BrandedLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-white px-4 font-ui">
      <MorphLoader />
      {label ? <p className="mt-4 text-[13px] text-ink-subtle">{label}</p> : null}
    </div>
  );
}

/**
 * MorphLoader — a clean, thin brand-orange ring spinner.
 */
export function MorphLoader({ size = 26 }: { size?: number }) {
  return (
    <span
      className="brand-spinner"
      role="status"
      aria-label="Loading"
      style={{ width: size, height: size }}
    />
  );
}

export function BrandMark({ size = 64 }: { size?: number }) {
  return (
    <img
      src={logo}
      alt="Ghorer Ranna"
      style={{ height: size, width: size }}
      className="rounded-xl object-contain"
    />
  );
}
