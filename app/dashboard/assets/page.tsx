"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cx, formatDate, readJsonArray, readJson, relativeDays, ticketNumber } from "@/lib/utils";
import { daysUntil } from "@/lib/utils";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorNote, Spinner, TableSkeleton } from "@/components/ui/Feedback";
import { StatusPill, assetToneFor } from "@/components/ui/Status";
import { useToast } from "@/components/ui/Toast";
import {
  IconArrowRight,
  IconAsset,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@/components/ui/Icons";

type Asset = {
  id: string;
  name: string;
  category: string;
  location: string | null;
  serialNumber: string | null;
  status: string;
  nextServiceDate: string | null;
  workOrders: { id: string; priority: string; type: string }[];
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "down", label: "Down" },
  { key: "operational", label: "Operational" },
  { key: "retired", label: "Retired" },
] as const;

const emptyForm = {
  name: "",
  category: "",
  location: "",
  serialNumber: "",
  purchaseDate: "",
  nextServiceDate: "",
  notes: "",
};

export default function AssetsPage() {
  const toast = useToast();

  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/assets");
      const result = await readJsonArray<Asset>(res);
      if (!result.ok) {
        setLoadError(result.error);
        setAssets([]);
        return;
      }
      setAssets(result.data);
    } catch {
      setLoadError("Could not reach the server.");
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          location: form.location || null,
          serialNumber: form.serialNumber || null,
          purchaseDate: form.purchaseDate || null,
          nextServiceDate: form.nextServiceDate || null,
          notes: form.notes || null,
        }),
      });
      const result = await readJson<Asset>(res);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`${form.name} added to the register.`);
      setForm(emptyForm);
      setFormOpen(false);
      load();
    } catch {
      setFormError("Could not reach the server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(asset: Asset) {
    const res = await fetch(`/api/assets/${asset.id}`, { method: "DELETE" });
    const result = await readJson<{ ok: true }>(res);
    if (!result.ok) throw new Error(result.error);
    toast.success(`${asset.name} removed.`);
    load();
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (filter !== "all" && a.status !== filter) return false;
      if (!q) return true;
      return [a.name, a.category, a.location, a.serialNumber, ticketNumber(a.id, "AST")]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [assets, query, filter]);

  const counts = useMemo(
    () => ({
      all: assets.length,
      down: assets.filter((a) => a.status === "down").length,
      operational: assets.filter((a) => a.status === "operational").length,
      retired: assets.filter((a) => a.status === "retired").length,
    }),
    [assets]
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Registry"
        title="Assets"
        subtitle="The equipment register for your operation — every machine and where it stands."
        action={
          <button className="btn-primary" onClick={() => setFormOpen(true)}>
            <IconPlus className="h-4 w-4" />
            New asset
          </button>
        }
      />

      {/* -------------------- Search + filters -------------------- */}
      <div
        className="reveal flex flex-col gap-3 sm:flex-row sm:items-center"
        style={{ "--d": "80ms" } as React.CSSProperties}
      >
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" />
          <input
            className="input pl-9"
            placeholder="Search by name, category, location or asset ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search assets"
          />
        </div>

        <div className="flex gap-1 rounded-lg border border-edge bg-white/[0.02] p-1">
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

      {/* --------------------------- List -------------------------- */}
      {loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : loadError ? (
        <ErrorNote message={loadError} />
      ) : assets.length === 0 ? (
        <EmptyState
          icon={<IconAsset />}
          title="No assets registered yet"
          body="Add your first piece of equipment and Torque starts tracking its status, service history and open work."
          action={
            <button className="btn-primary" onClick={() => setFormOpen(true)}>
              <IconPlus className="h-4 w-4" />
              Register an asset
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconSearch />}
          title="Nothing matches"
          body="No assets match that search and filter combination. Try widening it."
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
        <>
          {/* Desktop table */}
          <div
            className="panel reveal hidden overflow-hidden md:block"
            style={{ "--d": "140ms" } as React.CSSProperties}
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-edge bg-white/[0.02] text-left">
                  {["Asset", "Asset ID", "Location", "Next service", "Open", "Status", ""].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-faint"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {visible.map((a, i) => {
                  const due = a.nextServiceDate ? daysUntil(a.nextServiceDate) : null;
                  return (
                    <tr
                      key={a.id}
                      className="reveal group border-b border-edge/60 transition-colors last:border-0 hover:bg-white/[0.028]"
                      style={{ "--d": `${160 + i * 40}ms` } as React.CSSProperties}
                    >
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/dashboard/assets/${a.id}`}
                          className="font-medium transition-colors hover:text-signal"
                        >
                          {a.name}
                        </Link>
                        <p className="text-xs text-fg-faint">{a.category}</p>
                      </td>
                      <td className="data px-4 py-3.5 text-fg-faint">{ticketNumber(a.id, "AST")}</td>
                      <td className="px-4 py-3.5 text-fg-dim">{a.location || "—"}</td>
                      <td className="px-4 py-3.5">
                        {a.nextServiceDate ? (
                          <span
                            className={cx(
                              "data",
                              due !== null && due < 0
                                ? "text-alert"
                                : due !== null && due <= 7
                                ? "text-warn"
                                : "text-fg-dim"
                            )}
                          >
                            {formatDate(a.nextServiceDate)}
                          </span>
                        ) : (
                          <span className="text-fg-faint">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {a.workOrders.length > 0 ? (
                          <span className="pill pill-warn">{a.workOrders.length}</span>
                        ) : (
                          <span className="data text-fg-faint">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={a.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          onClick={() => setDeleteTarget(a)}
                          aria-label={`Delete ${a.name}`}
                          className="rounded-md p-1.5 text-fg-faint opacity-0 transition-all hover:bg-alert/10 hover:text-alert focus-visible:opacity-100 group-hover:opacity-100"
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {visible.map((a, i) => {
              const tone = assetToneFor(a.status);
              return (
                <Link
                  key={a.id}
                  href={`/dashboard/assets/${a.id}`}
                  className="panel-interactive reveal block p-4"
                  style={{ "--d": `${120 + i * 50}ms` } as React.CSSProperties}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{a.name}</p>
                      <p className="data mt-0.5 truncate text-fg-faint">
                        {ticketNumber(a.id, "AST")} · {a.category}
                      </p>
                    </div>
                    <span className={cx("dot mt-2 shrink-0", tone.dot)} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusPill status={a.status} />
                    {a.workOrders.length > 0 && (
                      <span className="pill pill-warn">{a.workOrders.length} open</span>
                    )}
                    {a.nextServiceDate && (
                      <span className="pill pill-muted">
                        service {relativeDays(a.nextServiceDate)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}

      {/* ------------------------ New asset ------------------------ */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Register an asset"
        description="Only name and category are required — the rest can follow later."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="a-name">
                Asset name
              </label>
              <input
                id="a-name"
                required
                className="input"
                value={form.name}
                onChange={set("name")}
                placeholder="e.g. Retort Unit 3"
              />
            </div>
            <div>
              <label className="label" htmlFor="a-category">
                Category
              </label>
              <input
                id="a-category"
                required
                className="input"
                value={form.category}
                onChange={set("category")}
                placeholder="e.g. Cooking equipment"
              />
            </div>
            <div>
              <label className="label" htmlFor="a-location">
                Location
              </label>
              <input
                id="a-location"
                className="input"
                value={form.location}
                onChange={set("location")}
                placeholder="e.g. Line 2"
              />
            </div>
            <div>
              <label className="label" htmlFor="a-serial">
                Serial number
              </label>
              <input id="a-serial" className="input" value={form.serialNumber} onChange={set("serialNumber")} />
            </div>
            <div>
              <label className="label" htmlFor="a-purchase">
                Purchase date
              </label>
              <input
                id="a-purchase"
                type="date"
                className="input"
                value={form.purchaseDate}
                onChange={set("purchaseDate")}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="a-next">
                Next service date
              </label>
              <input
                id="a-next"
                type="date"
                className="input"
                value={form.nextServiceDate}
                onChange={set("nextServiceDate")}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="a-notes">
                Notes
              </label>
              <textarea
                id="a-notes"
                rows={3}
                className="input"
                value={form.notes}
                onChange={set("notes")}
                placeholder="Anything the next technician should know."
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
                  Registering…
                </>
              ) : (
                <>
                  Register asset
                  <IconArrowRight className="nudge-x h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDelete(deleteTarget!)}
        title={`Delete ${deleteTarget?.name ?? "asset"}?`}
        body="This removes the asset and every work order recorded against it. It cannot be undone."
        confirmLabel="Delete asset"
      />
    </div>
  );
}
