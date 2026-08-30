import logo from "@/assets/logo.png";

export function BrandedLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <MorphLoader />
      <p className="mt-6 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

/**
 * MorphLoader — three tiny cubes that shape-shift (square → round roti →
 * bowl → samosa) in the brand orange. Subtle, modern, no glow.
 */
export function MorphLoader({ size = 14 }: { size?: number }) {
  const style = { width: size, height: size };
  return (
    <div className="morph-loader" role="status" aria-label="Loading">
      <span className="morph-cube" style={style} aria-hidden="true" />
      <span className="morph-cube" style={style} aria-hidden="true" />
      <span className="morph-cube" style={style} aria-hidden="true" />
    </div>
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
