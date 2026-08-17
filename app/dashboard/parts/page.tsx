"use client";

import { useEffect, useState } from "react";

type PartItem = {
  id: string;
  name: string;
  sku: string | null;
  quantityOnHand: number;
  reorderLevel: number;
  unitCost: number | null;
};

export default function PartsPage() {
  const [parts, setParts] = useState<PartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [quantityOnHand, setQuantityOnHand] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [unitCost, setUnitCost] = useState("");

  const [logTarget, setLogTarget] = useState<PartItem | null>(null);
  const [logDate, setLogDate] = useState(new Date().toISOString().slice(0, 10));
  const [logAmount, setLogAmount] = useState("");
  const [logType, setLogType] = useState<"usage" | "restock">("usage");
  const [logReason, setLogReason] = useState("");
  const [savingLog, setSavingLog] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/parts");
    setParts(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/parts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        sku: sku || null,
        quantityOnHand: Number(quantityOnHand),
        reorderLevel: reorderLevel ? Number(reorderLevel) : 0,
        unitCost: unitCost ? Number(unitCost) : null,
      }),
    });
    setSaving(false);
    setName("");
    setSku("");
    setQuantityOnHand("");
    setReorderLevel("");
    setUnitCost("");
    setShowForm(false);
    load();
  }

  async function handleLog(e: React.FormEvent) {
    e.preventDefault();
    if (!logTarget || !logAmount) return;
    setSavingLog(true);
    const amount = Math.abs(Number(logAmount));
    const changeQty = logType === "usage" ? -amount : amount;
    await fetch(`/api/parts/${logTarget.id}/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: logDate, changeQty, reason: logReason || null }),
    });
    setSavingLog(false);
    setLogTarget(null);
    setLogAmount("");
    setLogReason("");
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Parts Inventory</h1>
          <p className="text-sm text-paper-dim mt-1">Spare parts on hand, with usage and restock history.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ New part"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="panel p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Part name</label>
              <input required className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Conveyor belt roller bearing" />
            </div>
            <div>
              <label className="label">SKU (optional)</label>
              <input className="input" value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
            <div>
              <label className="label">Quantity on hand</label>
              <input type="number" min={0} required className="input" value={quantityOnHand} onChange={(e) => setQuantityOnHand(e.target.value)} />
            </div>
            <div>
              <label className="label">Reorder level</label>
              <input type="number" min={0} className="input" value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} />
            </div>
            <div>
              <label className="label">Unit cost (optional)</label>
              <input type="number" min={0} step="0.01" className="input" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Adding..." : "Add part"}
          </button>
        </form>
      )}

      {logTarget && (
        <form onSubmit={handleLog} className="panel p-5 space-y-4">
          <h3 className="font-display font-bold tracking-wide">Log for {logTarget.name}</h3>
          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="label">Type</label>
              <select className="input" value={logType} onChange={(e) => setLogType(e.target.value as any)}>
                <option value="usage">Usage</option>
                <option value="restock">Restock</option>
              </select>
            </div>
            <div>
              <label className="label">Quantity</label>
              <input type="number" min={0} required className="input" value={logAmount} onChange={(e) => setLogAmount(e.target.value)} />
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={logDate} onChange={(e) => setLogDate(e.target.value)} />
            </div>
            <div>
              <label className="label">Reason (optional)</label>
              <input className="input" value={logReason} onChange={(e) => setLogReason(e.target.value)} placeholder="e.g. WO-4F3A9C" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={savingLog} className="btn-primary">
              {savingLog ? "Saving..." : "Save log"}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setLogTarget(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-paper-dim">Loading...</p>
      ) : parts.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-paper-dim">No parts yet. Add one to start tracking inventory.</p>
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-raised text-paper-dim text-left uppercase text-xs tracking-wide">
              <tr>
                <th className="px-4 py-3 font-semibold">Part</th>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">On Hand</th>
                <th className="px-4 py-3 font-semibold">Reorder Level</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="font-mono text-sm">
              {parts.map((p) => {
                const low = p.quantityOnHand <= p.reorderLevel;
                return (
                  <tr key={p.id} className="border-t border-ink-line">
                    <td className="px-4 py-3 font-body font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-paper-faint">{p.sku || "—"}</td>
                    <td className="px-4 py-3">{p.quantityOnHand}</td>
                    <td className="px-4 py-3">{p.reorderLevel}</td>
                    <td className="px-4 py-3">
                      <span className={low ? "text-rust" : "text-moss"}>{low ? "LOW STOCK" : "OK"}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="btn-ghost" onClick={() => setLogTarget(p)}>
                        Log usage/restock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
