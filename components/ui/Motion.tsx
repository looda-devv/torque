"use client";

import { useEffect, useRef, useState } from "react";

/**
 * True once the element has entered the viewport (fires once).
 *
 * A plain IntersectionObserver is not enough on its own: it never reports an
 * intersection while the document is hidden, so a dashboard opened in a
 * background tab would sit at zero on every figure until the user scrolled.
 * The timer below guarantees the real value always appears; when the page is
 * genuinely visible the observer wins the race and the animation still plays.
 */
function useInView<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(!enabled);

  useEffect(() => {
    if (!enabled) return;
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);

    const fallback = setTimeout(() => {
      setInView(true);
      observer.disconnect();
    }, 1200);

    return () => {
      clearTimeout(fallback);
      observer.disconnect();
    };
  }, [enabled]);

  return { ref, inView };
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Counts from 0 up to `value` with an ease-out curve once scrolled into view.
 * Snaps straight to the value when the user prefers reduced motion.
 */
export function CountUp({
  value,
  duration = 1100,
  className,
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    // requestAnimationFrame is paused while the document is hidden, so an
    // rAF-driven count would freeze at zero in a background tab. Snap instead —
    // a correct figure with no animation beats an animated wrong one.
    const hidden = typeof document !== "undefined" && document.hidden;
    if (hidden || prefersReducedMotion() || value === 0) {
      setShown(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(value * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, value, duration]);

  return (
    <span ref={ref} className={className}>
      {shown}
    </span>
  );
}

/**
 * Circular gauge. The arc draws itself in by animating stroke-dashoffset once
 * the ring scrolls into view.
 */
export function GaugeRing({
  value,
  max,
  tone = "signal",
  size = 132,
  label,
  caption,
}: {
  value: number;
  max: number;
  tone?: "signal" | "alert" | "warn" | "flux";
  size?: number;
  label?: string;
  caption?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = inView ? circumference * (1 - ratio) : circumference;

  const colors = {
    signal: "#46E5C4",
    alert: "#FF6B5B",
    warn: "#FFB347",
    flux: "#8B7CF6",
  } as const;
  const color = colors[tone];

  return (
    <div ref={ref} className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1E242E"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1.3s cubic-bezier(0.16,1,0.3,1)",
            filter: `drop-shadow(0 0 6px ${color}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-semibold tabular-nums" style={{ color }}>
          {label ?? `${Math.round(ratio * 100)}%`}
        </span>
        {caption && (
          <span className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Minimal bar chart used for the 6-month work order trend. Bars grow from the
 * baseline in sequence once visible.
 */
export function BarSeries({
  data,
  tone = "signal",
}: {
  data: { label: string; value: number }[];
  tone?: "signal" | "flux";
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const peak = Math.max(1, ...data.map((d) => d.value));
  const color = tone === "signal" ? "bg-signal" : "bg-flux";

  return (
    <div ref={ref} className="flex h-32 items-end gap-2">
      {data.map((d, i) => (
        <div key={d.label} className="group flex flex-1 flex-col items-center gap-2">
          <div className="relative flex w-full flex-1 items-end">
            <div
              className={`w-full rounded-t-sm ${color} origin-bottom transition-all duration-700 ease-out group-hover:brightness-125`}
              style={{
                height: inView ? `${Math.max(3, (d.value / peak) * 100)}%` : "0%",
                transitionDelay: `${i * 70}ms`,
                opacity: 0.35 + 0.65 * (d.value / peak),
              }}
            />
            <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded border border-edge-lit bg-overlay px-1.5 py-0.5 font-mono text-[10px] tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
              {d.value}
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-fg-faint">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}
