"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  cx,
  formatDate,
  formatMoney,
  readJson,
  relativeDays,
  ticketNumber,
  daysUntil,
} from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { CardSkeleton, EmptyState, ErrorNote, Spinner } from "@/components/ui/Feedback";
import {
  PriorityTag,
  StatusPill,
  WorkOrderStatusTag,
  priorityToneFor,
} from "@/components/ui/Status";
import { useToast } from "@/components/ui/Toast";
import {
  IconAlert,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconPlay,
  IconPlus,
  IconTicket,
  IconTrash,
  IconWrench,
} from "@/components/ui/Icons";

type WorkOrder = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  priority: string;
  status: string;
  assignedTo: string | null;
  cost: number | null;
  dateOpened: string;
  dateCompleted: string | null;
};

type AssetDetail = {
  id: string;
  name: string;
  category: string;
  location: string | null;
  serialNumber: string | null;
  status: string;
  purchaseDate: string | null;
  lastServiceDate: string | null;
  nextServiceDate: string | null;
  notes: string | null;
  workOrders: WorkOrder[];
};

const emptyForm = {
  title: "",
  description: "",
  type: "corrective" as "corrective" | "preventive",
  priority: "medium" as "low" | "medium" | "high" | "critical",
  assignedTo: "",
};

export default function AssetDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const toast = useToast();

  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [completing, setCompleting] = useState<WorkOrder | null>(null);
  const [cost, setCost] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkOrder | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch(`/api/assets/${id}`);
      const result = await readJson<AssetDetail>(res);
      if (!result.ok) {
        setLoadError(result.error);
        setAsset(null);
        return;
      }
      setAsset(result.data);
    } catch {
      setLoadError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function createWorkOrder(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch(`/api/assets/${id}/workorders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          description: form.description || null,
          assignedTo: form.assignedTo || null,
        }),
      });
      const result = await readJson<WorkOrder>(res);
      // The old version fired and forgot: a rejected ticket closed the form as
      // though it had saved. Surface the reason instead.
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success("Work order opened.");
      setForm(emptyForm);
      setFormOpen(false);
      load();
    } catch {
      setFormError("Could not reach the server.");
    } finally {
      setSaving(false);
    }
  }

  async function patchWorkOrder(wo: WorkOrder, body: Record<string, unknown>, message: string) {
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

  async function startWork(wo: WorkOrder) {
    await patchWorkOrder(wo, { status: "in_progress" }, `${ticketNumber(wo.id, "WO")} started.`);
  }

  async function confirmComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!completing) return;
    const parsedCost = cost.trim() === "" ? undefined : Number(cost);
    const ok = await patchWorkOrder(
      completing,
      { status: "completed", ...(parsedCost !== undefined ? { cost: parsedCost } : {}) },
      `${ticketNumber(completing.id, "WO")} completed.`
    );
    if (ok) {
      setCompleting(null);
      setCost("");
    }
  }

  async function deleteWorkOrder(wo: WorkOrder) {
    const res = await fetch(`/api/workorders/${wo.id}`, { method: "DELETE" });
    const result = await readJson<{ ok: true }>(res);
    if (!result.ok) throw new Error(result.error);
    toast.success("Work order deleted.");
    load();
  }

  async function toggleRetired() {
    if (!asset) return;
    const next = asset.status === "retired" ? "operational" : "retired";
    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const result = await readJson<AssetDetail>(res);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(next === "retired" ? "Asset retired." : "Asset reinstated.");
      load();
    } catch {
      toast.error("Could not reach the server.");
    }
  }

  const stats = useMemo(() => {
    if (!asset) return null;
    const open = asset.workOrders.filter((w) => w.status !== "completed");
    const spend = asset.workOrders.reduce((sum, w) => sum + (w.cost ?? 0), 0);
    return { open: open.length, total: asset.workOrders.length, spend };
  }, [asset]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (loadError || !asset) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/assets" className="btn-ghost">
          <IconArrowLeft className="h-3 w-3" />
          Back to assets
        </Link>
        <EmptyState
          icon={<IconAlert />}
          title="Asset unavailable"
          body={loadError || "This asset does not exist, or belongs to another organisation."}
          action={
            <Link href="/dashboard/assets" className="btn-secondary">
              Back to the register
            </Link>
          }
        />
      </div>
    );
  }

  const retired = asset.status === "retired";
  const dueIn = asset.nextServiceDate ? daysUntil(asset.nextServiceDate) : null;

  return (
    <div className="space-y-7">
      <Link href="/dashboard/assets" className="btn-ghost reveal group -ml-2">
        <IconArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
        Back to assets
      </Link>

      {/* --------------------------- Header ------------------------- */}
      <header
        className="reveal flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
        style={{ "--d": "50ms" } as React.CSSProperties}
      >
        <div className="min-w-0">
          <p className="data text-fg-faint">{ticketNumber(asset.id, "AST")}</p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold sm:text-4xl">{asset.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-dim">
            <span>{asset.category}</span>
            {asset.location && (
              <>
                <span className="text-fg-faint">·</span>
                <span>{asset.location}</span>
              </>
            )}
            {asset.serialNumber && (
              <>
                <span className="text-fg-faint">·</span>
                <span className="data">S/N {asset.serialNumber}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <StatusPill status={asset.status} />
          <button className="btn-secondary btn-sm" onClick={toggleRetired}>
            {retired ? "Reinstate" : "Retire"}
          </button>
        </div>
      </header>

      {/* --------------------------- Stats -------------------------- */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Last serviced",
            value: asset.lastServiceDate ? formatDate(asset.lastServiceDate) : "No record",
            sub: asset.lastServiceDate ? relativeDays(asset.lastServiceDate) : undefined,
            tone: "text-fg",
          },
          {
            label: "Next service",
            value: asset.nextServiceDate ? formatDate(asset.nextServiceDate) : "Not scheduled",
            sub: asset.nextServiceDate ? relativeDays(asset.nextServiceDate) : undefined,
            tone:
              dueIn !== null && dueIn < 0
                ? "text-alert"
                : dueIn !== null && dueIn <= 7
                ? "text-warn"
                : "text-fg",
          },
          {
            label: "Open work orders",
            value: String(stats?.open ?? 0),
            sub: `${stats?.total ?? 0} lifetime`,
            tone: (stats?.open ?? 0) > 0 ? "text-warn" : "text-signal",
          },
          {
            label: "Maintenance spend",
            value: formatMoney(stats?.spend ?? 0),
            sub: "recorded on tickets",
            tone: "text-fg",
          },
        ].map((s, i) => (
          <div
            key={s.label}
            className="panel reveal p-4"
            style={{ "--d": `${110 + i * 60}ms` } as React.CSSProperties}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">
              {s.label}
            </p>
            <p className={cx("mt-2 font-display text-lg font-semibold", s.tone)}>{s.value}</p>
            {s.sub && <p className="mt-0.5 text-xs text-fg-faint">{s.sub}</p>}
          </div>
        ))}
      </section>

      {asset.notes && (
        <section
          className="panel reveal p-5"
          style={{ "--d": "350ms" } as React.CSSProperties}
        >
          <p className="eyebrow-muted">Notes</p>
          <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-fg-dim">
            {asset.notes}
          </p>
        </section>
      )}

      {/* ------------------------ Work orders ----------------------- */}
      <section className="space-y-4">
        <div
          className="reveal flex items-center justify-between"
          style={{ "--d": "400ms" } as React.CSSProperties}
        >
          <div>
            <h2 className="font-display text-xl font-semibold">Work orders</h2>
            <p className="mt-0.5 text-sm text-fg-dim">
              Newest and most urgent first. Completing the last open corrective ticket brings
              this asset back up.
            </p>
          </div>
          <button
            className="btn-primary shrink-0"
            onClick={() => setFormOpen(true)}
            disabled={retired}
            title={retired ? "Reinstate this asset before opening work orders" : undefined}
          >
            <IconPlus className="h-4 w-4" />
            <span className="hidden sm:inline">Open work order</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>

        {asset.workOrders.length === 0 ? (
          <EmptyState
            icon={<IconTicket />}
            title="No work orders yet"
            body="Nothing has been raised against this asset. Open a ticket when it needs attention or a scheduled service falls due."
          />
        ) : (
          <div className="space-y-3">
            {asset.workOrders.map((wo, i) => {
              const tone = priorityToneFor(wo.priority);
              const done = wo.status === "completed";
              const busy = busyId === wo.id;

              return (
                <article
                  key={wo.id}
                  className={cx("ticket reveal", done && "opacity-70 hover:opacity-100")}
                  style={{ "--d": `${440 + i * 55}ms` } as React.CSSProperties}
                >
                  <span className={cx("ticket-spine", tone.spine)} aria-hidden />

                  <div className="flex items-start justify-between gap-4 pl-2">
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
                      {wo.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-fg-dim">
                          {wo.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <PriorityTag priority={wo.priority} />
                      <WorkOrderStatusTag status={wo.status} />
                    </div>
                  </div>

                  <span className="ticket-perf" aria-hidden />

                  <div className="flex flex-wrap items-center justify-between gap-3 pl-2">
                    <div className="data flex flex-wrap items-center gap-x-3 gap-y-1 text-fg-faint">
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
                      {wo.dateCompleted && <span>· closed {formatDate(wo.dateCompleted)}</span>}
                      {wo.cost !== null && (
                        <span className="text-fg-dim">· {formatMoney(wo.cost)}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {wo.status === "open" && (
                        <button className="btn-ghost" onClick={() => startWork(wo)} disabled={busy}>
                          {busy ? <Spinner className="h-3 w-3" /> : <IconPlay className="h-3 w-3" />}
                          Start work
                        </button>
                      )}
                      {wo.status === "in_progress" && (
                        <button
                          className="btn-ghost"
                          onClick={() => {
                            setCompleting(wo);
                            setCost(wo.cost !== null ? String(wo.cost) : "");
                          }}
                          disabled={busy}
                        >
                          <IconCheck className="h-3 w-3" />
                          Mark complete
                        </button>
                      )}
                      <button
                        onClick={() => setDeleteTarget(wo)}
                        aria-label={`Delete ${ticketNumber(wo.id, "WO")}`}
                        className="rounded-md p-1.5 text-fg-faint transition-colors hover:bg-alert/10 hover:text-alert"
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* --------------------- New work order ---------------------- */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Open a work order"
        description={`Against ${asset.name}.`}
      >
        <form onSubmit={createWorkOrder} className="space-y-4">
          <div>
            <label className="label" htmlFor="w-title">
              Title
            </label>
            <input
              id="w-title"
              required
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Replace worn conveyor belt"
            />
          </div>
          <div>
            <label className="label" htmlFor="w-desc">
              Description
            </label>
            <textarea
              id="w-desc"
              rows={3}
              className="input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="What was observed, and by whom."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="w-type">
                Type
              </label>
              <select
                id="w-type"
                className="input"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as typeof f.type }))}
              >
                <option value="corrective">Corrective (repair)</option>
                <option value="preventive">Preventive</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="w-priority">
                Priority
              </label>
              <select
                id="w-priority"
                className="input"
                value={form.priority}
                onChange={(e) =>
                  setForm((f) => ({ ...f, priority: e.target.value as typeof f.priority }))
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="w-assigned">
                Assigned to
              </label>
              <input
                id="w-assigned"
                className="input"
                value={form.assignedTo}
                onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))}
                placeholder="Optional"
              />
            </div>
          </div>

          {form.type === "corrective" && (
            <p className="flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/[0.07] px-3 py-2.5 text-sm text-warn">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
              Opening a corrective work order marks this asset as down until it is closed.
            </p>
          )}

          {formError && <ErrorNote message={formError} />}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary group">
              {saving ? (
                <>
                  <Spinner />
                  Opening…
                </>
              ) : (
                <>
                  Open work order
                  <IconArrowRight className="nudge-x h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* ------------------------ Complete -------------------------- */}
      <Modal
        open={completing !== null}
        onClose={() => setCompleting(null)}
        title="Complete work order"
        description={completing ? completing.title : ""}
        size="sm"
      >
        <form onSubmit={confirmComplete} className="space-y-4">
          <div>
            <label className="label" htmlFor="w-cost">
              Cost (optional)
            </label>
            <input
              id="w-cost"
              type="number"
              min={0}
              step="0.01"
              className="input"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="0.00"
            />
            <p className="mt-1.5 text-xs text-fg-faint">
              Recorded against the asset and included in the work order export.
            </p>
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

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteWorkOrder(deleteTarget!)}
        title="Delete work order?"
        body="The ticket and its history are removed permanently. If it was the reason this asset is down, the asset returns to operational."
        confirmLabel="Delete ticket"
      />
    </div>
  );
}
