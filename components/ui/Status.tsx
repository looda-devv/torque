import { cx } from "@/lib/utils";
import { IconAlert, IconCheck, IconClock, IconWrench } from "./Icons";

/* ---------------------------------------------------------------- */
/* Asset status                                                      */
/* ---------------------------------------------------------------- */

const assetTone: Record<string, { pill: string; dot: string; text: string; label: string }> = {
  operational: { pill: "pill-signal", dot: "dot-signal", text: "text-signal", label: "Operational" },
  down: { pill: "pill-alert", dot: "dot-alert", text: "text-alert", label: "Down" },
  retired: { pill: "pill-muted", dot: "dot-muted", text: "text-fg-faint", label: "Retired" },
};

export function assetToneFor(status: string) {
  return assetTone[status] ?? assetTone.retired;
}

export function StatusPill({ status, pulse = true }: { status: string; pulse?: boolean }) {
  const tone = assetToneFor(status);
  return (
    <span className={cx("pill", tone.pill)}>
      <span
        className={cx(
          "dot",
          tone.dot,
          pulse && status === "down" && "ring-pulse-alert rounded-full"
        )}
      />
      {tone.label}
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Work order priority                                               */
/* ---------------------------------------------------------------- */

const priorityTone: Record<string, { pill: string; spine: string; label: string }> = {
  critical: { pill: "pill-alert", spine: "bg-alert", label: "Critical" },
  high: { pill: "pill-warn", spine: "bg-warn", label: "High" },
  medium: { pill: "pill-flux", spine: "bg-flux", label: "Medium" },
  low: { pill: "pill-muted", spine: "bg-edge-bright", label: "Low" },
};

export function priorityToneFor(priority: string) {
  return priorityTone[priority] ?? priorityTone.low;
}

export function PriorityTag({ priority }: { priority: string }) {
  const tone = priorityToneFor(priority);
  return <span className={cx("pill", tone.pill)}>{tone.label}</span>;
}

/* ---------------------------------------------------------------- */
/* Work order status                                                 */
/* ---------------------------------------------------------------- */

const woTone: Record<string, { pill: string; label: string; icon: React.ReactNode }> = {
  open: { pill: "pill-warn", label: "Open", icon: <IconClock className="h-3 w-3" /> },
  in_progress: {
    pill: "pill-flux",
    label: "In progress",
    icon: <IconWrench className="h-3 w-3" />,
  },
  completed: { pill: "pill-signal", label: "Completed", icon: <IconCheck className="h-3 w-3" /> },
};

export function WorkOrderStatusTag({ status }: { status: string }) {
  const tone = woTone[status] ?? {
    pill: "pill-muted",
    label: status,
    icon: <IconAlert className="h-3 w-3" />,
  };
  return (
    <span className={cx("pill", tone.pill)}>
      {tone.icon}
      {tone.label}
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Stock level                                                       */
/* ---------------------------------------------------------------- */

export function StockTag({ onHand, reorderLevel }: { onHand: number; reorderLevel: number }) {
  if (onHand === 0) {
    return (
      <span className="pill pill-alert">
        <span className="dot dot-alert ring-pulse-alert rounded-full" />
        Out of stock
      </span>
    );
  }
  if (onHand <= reorderLevel) {
    return (
      <span className="pill pill-warn">
        <span className="dot dot-warn" />
        Reorder
      </span>
    );
  }
  return (
    <span className="pill pill-signal">
      <span className="dot dot-signal" />
      In stock
    </span>
  );
}
