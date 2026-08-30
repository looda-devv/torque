import { cx } from "@/lib/utils";

/**
 * The mark: a torque arrow curling around a hex nut. Drawn rather than
 * lettered so it survives being shrunk into the collapsed rail.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "relative flex h-9 w-9 items-center justify-center rounded-lg border border-signal/30 bg-signal/[0.08]",
        className
      )}
    >
      <span className="absolute inset-0 rounded-lg bg-signal/20 blur-md" aria-hidden />
      <svg viewBox="0 0 24 24" className="relative h-5 w-5" aria-hidden>
        <path
          d="m12 6.4 4 2.3v4.6l-4 2.3-4-2.3V8.7l4-2.3Z"
          fill="none"
          stroke="#46E5C4"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M17.8 6.6A7.5 7.5 0 1 0 19.5 12"
          fill="none"
          stroke="#46E5C4"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path d="M19.9 5.2v3.6h-3.6" fill="none" stroke="#46E5C4" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx("font-display text-[17px] font-bold tracking-[0.18em]", className)}>
      TORQUE
    </span>
  );
}
