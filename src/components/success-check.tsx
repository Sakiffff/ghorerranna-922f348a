/**
 * SuccessCheck — icon-only success confirmation (no text).
 */
export function SuccessCheck({ size = 72 }: { size?: number }) {
  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center bg-white px-6"
      role="status"
      aria-label="Saved"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 52 52"
        fill="none"
        aria-hidden="true"
        className="success-ring"
      >
        <circle cx="26" cy="26" r="24" fill="#F09602" fillOpacity="0.1" />
        <circle cx="26" cy="26" r="24" stroke="#F09602" strokeWidth="2" />
        <path
          className="success-check"
          d="M16 26.5 L23 33.5 L36 20"
          stroke="#F09602"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
