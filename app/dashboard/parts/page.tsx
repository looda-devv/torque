"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { cx, formatDate, formatMoney, readJson, readJsonArray } from "@/lib/utils";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorNote, Spinner, TableSkeleton } from "@/components/ui/Feedback";
import { StockTag } from "@/components/ui/Status";
import { useToast } from "@/components/ui/Toast";
import {
  IconAlert,
  IconArrowRight,
  IconParts,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@/components/ui/Icons";

type PartLog = {
  id: string;
  date: string;
  changeQty: number;
  reason: string | null;
};

type PartItem = {
  id: string;
  name: string;
  sku: string | null;
  quantityOnHand: number;
  reorderLevel: number;
  unitCost: number | null;
  logs: PartLog[];
};

const emptyForm = { name: "", sku: "", quantityOnHand: "", reorderLevel: "", unitCost: "" };

export default function PartsPage() {
  const toast = useToast();

  const [parts, setParts] = useState<PartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [logTarget, setLogTarget] = useState<PartItem | null>(null);
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logAmount, setLogAmount] = useState("");
  const [logType, setLogType] = useState<"usage" | "restock">("usage");
  const [logReason, setLogReason] = useState("");
  const [savingLog, setSavingLog] = useState(false);
  const [logError, setLogError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<PartItem | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/parts");
      const result = await readJsonArray<PartItem>(res);
      if (!result.ok) {
        setLoadError(result.error);
        setParts([]);
        return;
      }
      setParts(result.data);
    } catch {
      setLoadError("Could not reach the server.");
      setParts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/parts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          sku: form.sku || null,
          quantityOnHand: Number(form.quantityOnHand || 0),
          reorderLevel: Number(form.reorderLevel || 0),
          unitCost: form.unitCost ? Number(form.unitCost) : null,
        }),
      });
      const result = await readJson<PartItem>(res);
      // Previously this ignored the response entirely, so a rejected part
      // silently vanished from the form and never appeared in the table.
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`${form.name} added to inventory.`);
      setForm(emptyForm);
      setFormOpen(false);
      load();
    } catch {
      setFormError("Could not reach the server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLog(e: React.FormEvent) {
    e.preventDefault();
    if (!logTarget) return;
    const amount = Math.abs(Number(logAmount));
    if (!amount) {
      setLogError("Enter a quantity greater than zero.");
      return;
    }

    setSavingLog(true);
    setLogError("");
    try {
      const changeQty = logType === "usage" ? -amount : amount;
      const res = await fetch(`/api/parts/${logTarget.id}/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: logDate, changeQty, reason: logReason || null }),
      });
      const result = await readJson<PartLog>(res);
      if (!result.ok) {
        setLogError(result.error);
        return;
      }
      toast.success(
        logType === "usage"
          ? `${amount} used from ${logTarget.name}.`
          : `${amount} added to ${logTarget.name}.`
      );
      setLogTarget(null);
      setLogAmount("");
      setLogReason("");
      load();
    } catch {
      setLogError("Could not reach the server.");
    } finally {
      setSavingLog(false);
    }
  }

  async function handleDelete(part: PartItem) {
    const res = await fetch(`/api/parts/${part.id}`, { method: "DELETE" });
    const result = await readJson<{ ok: true }>(res);
    if (!result.ok) throw new Error(result.error);
    toast.success(`${part.name} removed.`);
    load();
  }

  const lowCount = parts.filter((p) => p.quantityOnHand <= p.reorderLevel).length;
  const stockValue = parts.reduce((sum, p) => sum + p.quantityOnHand * (p.unitCost ?? 0), 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parts.filter((p) => {
      if (lowOnly && p.quantityOnHand > p.reorderLevel) return false;
      if (!q) return true;
      return [p.name, p.sku].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [parts, query, lowOnly]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Inventory"
        title="Parts"
        subtitle="Spare parts on hand, with the usage and restock history behind every number."
        action={
          <button className="btn-primary" onClick={() => setFormOpen(true)}>
            <IconPlus className="h-4 w-4" />
            New part
          </button>
        }
      />

      {/* Summary strip */}
      {parts.length > 0 && (
        <section
          className="reveal grid grid-cols-3 gap-3"
          style={{ "--d": "60ms" } as React.CSSProperties}
        >
          {[
            { label: "Line items", value: String(parts.length), tone: "text-fg" },
            {
              label: "Need reorder",
              value: String(lowCount),
              tone: lowCount > 0 ? "text-warn" : "text-signal",
            },
            { label: "Stock value", value: formatMoney(stockValue), tone: "text-fg" },
          ].map((s) => (
            <div key={s.label} className="panel p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">
                {s.label}
              </p>
              <p className={cx("mt-2 font-display text-xl font-semibold", s.tone)}>{s.value}</p>
            </div>
          ))}
        </section>
      )}

      <div
        className="reveal flex flex-col gap-3 sm:flex-row sm:items-center"
        style={{ "--d": "110ms" } as React.CSSProperties}
      >
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" />
          <input
            className="input pl-9"
            placeholder="Search parts by name or SKU…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search parts"
          />
        </div>
        <button
          onClick={() => setLowOnly((v) => !v)}
          className={cx(
            "btn shrink-0 border px-3 py-2 text-xs uppercase tracking-wider",
            lowOnly
              ? "border-warn/50 bg-warn/[0.12] text-warn"
              : "border-edge-lit bg-white/[0.03] text-fg-dim hover:text-fg"
          )}
        >
          <IconAlert className="h-3.5 w-3.5" />
          Reorder only
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : loadError ? (
        <ErrorNote message={loadError} />
      ) : parts.length === 0 ? (
        <EmptyState
          icon={<IconParts />}
          title="No parts tracked yet"
          body="Add the spares you keep on the shelf, and Torque tracks every unit in and out against a reorder level."
          action={
            <button className="btn-primary" onClick={() => setFormOpen(true)}>
              <IconPlus className="h-4 w-4" />
              Add a part
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconSearch />}
          title="Nothing matches"
          body="No parts match that search."
          action={
            <button
              className="btn-secondary"
              onClick={() => {
                setQuery("");
                setLowOnly(false);
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((p, i) => {
            const open = expanded === p.id;
            const pct = p.reorderLevel > 0
              ? Math.min(100, (p.quantityOnHand / (p.reorderLevel * 2)) * 100)
              : 100;
            const low = p.quantityOnHand <= p.reorderLevel;

            return (
              <article
                key={p.id}
                className="panel reveal overflow-hidden"
                style={{ "--d": `${150 + i * 45}ms` } as React.CSSProperties}
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <h3 className="truncate font-medium">{p.name}</h3>
                      <StockTag onHand={p.quantityOnHand} reorderLevel={p.reorderLevel} />
                    </div>
                    <p className="data mt-1 text-fg-faint">
                      {p.sku || "no SKU"} · {formatMoney(p.unitCost)} each
                    </p>

                    {/* Stock level against the reorder threshold */}
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={cx(
                            "h-full rounded-full transition-all duration-1000 ease-out",
                            p.quantityOnHand === 0
                              ? "bg-alert"
                              : low
                              ? "bg-warn"
                              : "bg-signal"
                          )}
                          style={{ width: `${Math.max(2, pct)}%` }}
                        />
                      </div>
                      <span className="data shrink-0 text-fg-faint">
                        reorder at {p.reorderLevel}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="text-right">
                      <p
                        className={cx(
                          "font-display text-2xl font-semibold tabular-nums",
                          p.quantityOnHand === 0 ? "text-alert" : low ? "text-warn" : "text-fg"
                        )}
                      >
                        {p.quantityOnHand}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-fg-faint">
                        on hand
                      </p>
                    </div>

                    <div className="flex flex-col gap-1">
                      <button
                        className="btn-ghost"
                        onClick={() => {
                          setLogTarget(p);
                          setLogError("");
                        }}
                      >
                        Log movement
                      </button>
                      <button
                        className="btn-ghost"
                        onClick={() => setExpanded(open ? null : p.id)}
                        aria-expanded={open}
                      >
                        {open ? "Hide history" : `History (${p.logs.length})`}
                      </button>
                    </div>

                    <button
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-md p-1.5 text-fg-faint transition-colors hover:bg-alert/10 hover:text-alert"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="animate-fade-up border-t border-edge bg-white/[0.015] px-4 py-3">
                    {p.logs.length === 0 ? (
                      <p className="py-2 text-sm text-fg-dim">
                        No movements recorded against this part yet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-edge/60">
                        {p.logs.map((log) => (
                          <li key={log.id} className="flex items-center justify-between gap-3 py-2">
                            <span className="min-w-0">
                              <span className="data block text-fg-faint">
                                {formatDate(log.date)}
                              </span>
                              {log.reason && (
                                <span className="block truncate text-sm text-fg-dim">
                                  {log.reason}
                                </span>
                              )}
                            </span>
                            <span
                              className={cx(
                                "data shrink-0 font-semibold",
                                log.changeQty < 0 ? "text-alert" : "text-signal"
                              )}
                            >
                              {log.changeQty > 0 ? "+" : ""}
                              {log.changeQty}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* --------------------------- New part ---------------------- */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Add a part"
        description="Set a reorder level and Torque flags the part before you run out."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="p-name">
                Part name
              </label>
              <input
                id="p-name"
                required
                className="input"
                value={form.name}
                onChange={set("name")}
                placeholder="e.g. Conveyor belt roller bearing"
              />
            </div>
            <div>
              <label className="label" htmlFor="p-sku">
                SKU
              </label>
              <input id="p-sku" className="input" value={form.sku} onChange={set("sku")} placeholder="Optional" />
            </div>
            <div>
              <label className="label" htmlFor="p-cost">
                Unit cost
              </label>
              <input
                id="p-cost"
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={form.unitCost}
                onChange={set("unitCost")}
                placeholder="Optional"
              />
            </div>
            <div>
              <label className="label" htmlFor="p-qty">
                Quantity on hand
              </label>
              <input
                id="p-qty"
                type="number"
                min={0}
                required
                className="input"
                value={form.quantityOnHand}
                onChange={set("quantityOnHand")}
              />
            </div>
            <div>
              <label className="label" htmlFor="p-reorder">
                Reorder level
              </label>
              <input
                id="p-reorder"
                type="number"
                min={0}
                className="input"
                value={form.reorderLevel}
                onChange={set("reorderLevel")}
                placeholder="0"
              />
            </div>
          </div>

          {formError && <ErrorNote message={formError} />}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary group">
              {saving ? (
                <>
                  <Spinner />
                  Adding…
                </>
              ) : (
                <>
                  Add part
                  <IconArrowRight className="nudge-x h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* ------------------------ Log movement --------------------- */}
      <Modal
        open={logTarget !== null}
        onClose={() => setLogTarget(null)}
        title="Log a movement"
        description={logTarget ? `${logTarget.name} — ${logTarget.quantityOnHand} on hand` : ""}
      >
        <form onSubmit={handleLog} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="l-type">
                Type
              </label>
              <select
                id="l-type"
                className="input"
                value={logType}
                onChange={(e) => setLogType(e.target.value as "usage" | "restock")}
              >
                <option value="usage">Usage (out)</option>
                <option value="restock">Restock (in)</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="l-qty">
                Quantity
              </label>
              <input
                id="l-qty"
                type="number"
                min={1}
                required
                className="input"
                value={logAmount}
                onChange={(e) => setLogAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="l-date">
                Date
              </label>
              <input
                id="l-date"
                type="date"
                className="input"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="l-reason">
                Reason
              </label>
              <input
                id="l-reason"
                className="input"
                value={logReason}
                onChange={(e) => setLogReason(e.target.value)}
                placeholder="e.g. WO-4F3A9C"
              />
            </div>
          </div>

          {logType === "usage" && logTarget && Number(logAmount) > logTarget.quantityOnHand && (
            <p className="flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/[0.07] px-3 py-2.5 text-sm text-warn">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
              Only {logTarget.quantityOnHand} in stock — stock cannot go negative.
            </p>
          )}

          {logError && <ErrorNote message={logError} />}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-secondary" onClick={() => setLogTarget(null)}>
              Cancel
            </button>
            <button type="submit" disabled={savingLog} className="btn-primary">
              {savingLog ? (
                <>
                  <Spinner />
                  Saving…
                </>
              ) : (
                "Save movement"
              )}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDelete(deleteTarget!)}
        title={`Delete ${deleteTarget?.name ?? "part"}?`}
        body="The part and its full movement history are removed permanently."
        confirmLabel="Delete part"
      />
    </div>
  );
}
