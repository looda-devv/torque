import { cx } from "@/lib/utils";
import { IconAlert } from "./Icons";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton", className)} />;
}

/** Placeholder rows that match the shape of a real data table. */
export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="panel overflow-hidden">
      <div className="flex gap-4 border-b border-edge bg-white/[0.02] px-4 py-3.5">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="flex gap-4 border-b border-edge/60 px-4 py-4 last:border-0"
          style={{ opacity: 1 - r * 0.13 }}
        >
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-3.5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="panel p-5" style={{ opacity: 1 - i * 0.18 }}>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-2.5 h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  icon,
  action,
}: {
  title: string;
  body: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <div className="relative mb-5">
        <span className="absolute inset-0 -z-10 animate-drift rounded-full bg-signal/15 blur-2xl" />
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-edge-lit bg-raised text-signal">
          {icon ?? <IconAlert />}
        </span>
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-fg-dim">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div className="field-error animate-fade-up">
      <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

/** Inline button spinner. Inherits the button's text colour. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "animate-spin rounded-full border-2 border-current border-t-transparent",
        className ?? "h-3.5 w-3.5"
      )}
      aria-hidden
    />
  );
}
