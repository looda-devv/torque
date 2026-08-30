import Link from "next/link";
import { cx } from "@/lib/utils";
import { CountUp } from "./Motion";
import { IconChevronRight } from "./Icons";

type Tone = "signal" | "alert" | "warn" | "flux";

const tones: Record<Tone, { text: string; glow: string; ring: string }> = {
  signal: { text: "text-signal", glow: "bg-signal/20", ring: "group-hover:border-signal/40" },
  alert: { text: "text-alert", glow: "bg-alert/20", ring: "group-hover:border-alert/40" },
  warn: { text: "text-warn", glow: "bg-warn/20", ring: "group-hover:border-warn/40" },
  flux: { text: "text-flux", glow: "bg-flux/20", ring: "group-hover:border-flux/40" },
};

export default function StatCard({
  label,
  value,
  tone = "signal",
  icon,
  href,
  hint,
  delay = 0,
}: {
  label: string;
  value: number;
  tone?: Tone;
  icon: React.ReactNode;
  href?: string;
  hint?: string;
  delay?: number;
}) {
  const t = tones[tone];

  const inner = (
    <>
      {/* Soft colour pool behind the figure, brightened on hover */}
      <span
        aria-hidden
        className={cx(
          "pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full blur-2xl transition-opacity duration-500",
          t.glow,
          "opacity-40 group-hover:opacity-80"
        )}
      />
      <div className="relative flex items-start justify-between">
        <span
          className={cx(
            "flex h-9 w-9 items-center justify-center rounded-lg border border-edge-lit bg-raised transition-colors duration-300",
            t.text,
            t.ring
          )}
        >
          {icon}
        </span>
        {href && (
          <IconChevronRight className="nudge-x h-4 w-4 text-fg-faint opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        )}
      </div>
      <p className={cx("metric relative mt-5", t.text)}>
        <CountUp value={value} />
      </p>
      <p className="relative mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-dim">
        {label}
      </p>
      {hint && <p className="relative mt-1.5 text-xs text-fg-faint">{hint}</p>}
    </>
  );

  const className = "panel-interactive panel-crest reveal group overflow-hidden p-5";
  const style = { "--d": `${delay}ms` } as React.CSSProperties;

  return href ? (
    <Link href={href} className={cx(className, "block")} style={style}>
      {inner}
    </Link>
  ) : (
    <div className={className} style={style}>
      {inner}
    </div>
  );
}
