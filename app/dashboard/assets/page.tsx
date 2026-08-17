"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate, ticketNumber } from "@/lib/utils";

type Asset = {
  id: string;
  name: string;
  category: string;
  location: string | null;
  status: string;
  nextServiceDate: string | null;
  workOrders: { id: string }[];
};

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [nextServiceDate, setNextServiceDate] = useState("");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/assets");
    setAssets(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        location: location || null,
        serialNumber: serialNumber || null,
        nextServiceDate: nextServiceDate || null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Could not create asset.");
      return;
    }
    setName("");
    setCategory("");
    setLocation("");
    setSerialNumber("");
    setNextServiceDate("");
    setShowForm(false);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Assets</h1>
          <p className="text-sm text-paper-dim mt-1">The equipment register for your operation.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ New asset"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="panel p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Asset name</label>
              <input required className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Retort Unit 3" />
            </div>
            <div>
              <label className="label">Category</label>
              <input required className="input" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Cooking equipment" />
            </div>
            <div>
              <label className="label">Location (optional)</label>
              <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Line 2" />
            </div>
            <div>
              <label className="label">Serial number (optional)</label>
              <input className="input" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} />
            </div>
            <div>
              <label className="label">Next service date (optional)</label>
              <input type="date" className="input" value={nextServiceDate} onChange={(e) => setNextServiceDate(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-sm text-rust">{error}</p>}
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Registering..." : "Register asset"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-paper-dim">Loading...</p>
      ) : assets.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-paper-dim">No assets registered yet. Add your first piece of equipment.</p>
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-raised text-paper-dim text-left uppercase text-xs tracking-wide">
              <tr>
                <th className="px-4 py-3 font-semibold">Asset</th>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold">Next Service</th>
                <th className="px-4 py-3 font-semibold">Open WOs</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="font-mono text-sm">
              {assets.map((a) => (
                <tr key={a.id} className="border-t border-ink-line hover:bg-ink-raised">
                  <td className="px-4 py-3 font-body">
                    <Link href={`/dashboard/assets/${a.id}`} className="font-medium text-paper hover:text-amber">
                      {a.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-paper-faint">{ticketNumber(a.id, "AST")}</td>
                  <td className="px-4 py-3 font-body">{a.category}</td>
                  <td className="px-4 py-3 font-body">{a.location || "—"}</td>
                  <td className="px-4 py-3">{a.nextServiceDate ? formatDate(a.nextServiceDate) : "—"}</td>
                  <td className="px-4 py-3">{a.workOrders.length}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <span className={`status-dot ${a.status}`} />
                      <span
                        className={
                          a.status === "operational"
                            ? "text-moss"
                            : a.status === "down"
                            ? "text-rust"
                            : "text-paper-faint"
                        }
                      >
                        {a.status.toUpperCase()}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
