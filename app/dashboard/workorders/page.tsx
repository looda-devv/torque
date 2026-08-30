"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cx, formatDate, formatMoney, readJson, readJsonArray, ticketNumber } from "@/lib/utils";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import { CardSkeleton, EmptyState, ErrorNote, Spinner } from "@/components/ui/Feedback";
import { PriorityTag, WorkOrderStatusTag, priorityToneFor } from "@/components/ui/Status";
import { useToast } from "@/components/ui/Toast";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconPlay,
  IconSearch,
  IconTicket,
  IconWrench,
} from "@/components/ui/Icons";

type WorkOrder = {
  id: string;
  title: string;
  type: string;
  priority: string;
  status: string;
  assignedTo: string | null;
  cost: number | null;
  dateOpened: string;
  dateCompleted: string | null;
  asset: { name: string };
  assetId: string;
};

const FILTERS = [
  { key: "active", label: "Active" },
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In progress" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default function WorkOrdersPage() {
  const toast = useToast();

  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<FilterKey>("active");
  const [query, setQuery] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<WorkOrder | null>(null);
  const [cost, setCost] = useState("");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/workorders");
      const result = await readJsonArray<WorkOrder>(res);
      if (!result.ok) {
        setLoadError(result.error);
        setOrders([]);
        return;
      }
      setOrders(result.data);
    } catch {
      setLoadError("Could not reach the server.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function patch(wo: WorkOrder, body: Record<string, unknown>, message: string) {
    setBusyId(wo.id);
    try {
      const res = await fetch(`/api/workorders/${wo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await readJson<WorkOrder>(res);
      if (!result.ok) {
        toast.error(result.error);
        return false;
      }
      toast.success(message);
      await load();
      return true;
    } catch {
      toast.error("Could not reach the server.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function confirmComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!completing) return;
    const parsed = cost.trim() === "" ? undefined : Number(cost);
    const ok = await patch(
      completing,
      { status: "completed", ...(parsed !== undefined ? { cost: parsed } : {}) },
      `${ticketNumber(completing.id, "WO")} completed.`
    );
    if (ok) {
      setCompleting(null);
      setCost("");
    }
  }

  const counts = useMemo(
    () => ({
      active: orders.filter((o) => o.status !== "completed").length,
      open: orders.filter((o) => o.status === "open").length,
      in_progress: orders.filter((o) => o.status === "in_progress").length,
      completed: orders.filter((o) => o.status === "completed").length,
      all: orders.length,
    }),
    [orders]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "active" && o.status === "completed") return false;
      if (filter !== "all" && filter !== "active" && o.status !== filter) return false;
      if (!q) return true;
      return [o.title, o.asset.name, o.assignedTo, ticketNumber(o.id, "WO")]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [orders, filter, query]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Queue"
        title="Work Orders"
        subtitle="Every ticket across every asset, most urgent first."
      />

      <div
        className="reveal flex flex-col gap-3 lg:flex-row lg:items-center"
        style={{ "--d": "80ms" } as React.CSSProperties}
      >
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" />
          <input
            className="input pl-9"
            placeholder="Search by title, asset, assignee or ticket number…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search work orders"
          />
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-edge bg-white/[0.02] p-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cx(
                "segment",
                filter === f.key && "segment-active bg-signal shadow-glow-signal"
              )}
            >
              {f.label}
              <span className="ml-1.5 opacity-60">{counts[f.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : loadError ? (
        <ErrorNote message={loadError} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<IconTicket />}
          title="No work orders yet"
          body="Tickets are raised from an asset's page. Open one the moment a machine needs attention."
          action={
            <Link href="/dashboard/assets" className="btn-primary group">
              Go to assets
              <IconArrowRight className="nudge-x h-4 w-4" />
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconSearch />}
          title="Nothing matches"
          body="No tickets match this search and filter combination."
          action={
            <button
              className="btn-secondary"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((wo, i) => {
            const tone = priorityToneFor(wo.priority);
            const done = wo.status === "completed";
            const busy = busyId === wo.id;

            return (
              <article
                key={wo.id}
                className={cx("ticket reveal", done && "opacity-70 hover:opacity-100")}
                style={{ "--d": `${100 + i * 45}ms` } as React.CSSProperties}
              >
                <span className={cx("ticket-spine", tone.spine)} aria-hidden />

                <div className="flex flex-col gap-4 pl-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="data text-fg-faint">{ticketNumber(wo.id, "WO")}</p>
                    <h3
                      className={cx(
                        "mt-1 font-display text-lg font-semibold",
                        done && "line-through decoration-fg-faint/60"
                      )}
                    >
                      {wo.title}
                    </h3>
                    <Link
                      href={`/dashboard/assets/${wo.assetId}`}
                      className="group mt-1 inline-flex items-center gap-1.5 text-sm text-signal transition-colors hover:text-signal-deep"
                    >
                      {wo.asset.name}
                      <IconArrowRight className="nudge-x h-3 w-3" />
                    </Link>

                    <div className="data mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-fg-faint">
                      <span className="inline-flex items-center gap-1.5">
                        {wo.type === "preventive" ? (
                          <IconClock className="h-3 w-3" />
                        ) : (
                          <IconWrench className="h-3 w-3" />
                        )}
                        {wo.type}
                      </span>
                      <span>opened {formatDate(wo.dateOpened)}</span>
                      {wo.assignedTo && <span>· {wo.assignedTo}</span>}
                      {wo.cost !== null && (
                        <span className="text-fg-dim">· {formatMoney(wo.cost)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-end">
                    <PriorityTag priority={wo.priority} />
                    <WorkOrderStatusTag status={wo.status} />

                    {wo.status === "open" && (
                      <button
                        className="btn-ghost sm:mt-1"
                        onClick={() => patch(wo, { status: "in_progress" }, `${ticketNumber(wo.id, "WO")} started.`)}
                        disabled={busy}
                      >
                        {busy ? <Spinner className="h-3 w-3" /> : <IconPlay className="h-3 w-3" />}
                        Start
                      </button>
                    )}
                    {wo.status === "in_progress" && (
                      <button
                        className="btn-ghost sm:mt-1"
                        onClick={() => {
                          setCompleting(wo);
                          setCost(wo.cost !== null ? String(wo.cost) : "");
                        }}
                        disabled={busy}
                      >
                        <IconCheck className="h-3 w-3" />
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={completing !== null}
        onClose={() => setCompleting(null)}
        title="Complete work order"
        description={completing ? completing.title : ""}
        size="sm"
      >
        <form onSubmit={confirmComplete} className="space-y-4">
          <div>
            <label className="label" htmlFor="q-cost">
              Cost (optional)
            </label>
            <input
              id="q-cost"
              type="number"
              min={0}
              step="0.01"
              className="input"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setCompleting(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busyId !== null}>
              {busyId !== null ? <Spinner /> : <IconCheck className="h-4 w-4" />}
              Complete
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
