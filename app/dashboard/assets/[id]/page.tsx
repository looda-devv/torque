"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { formatDate, ticketNumber } from "@/lib/utils";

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
  lastServiceDate: string | null;
  nextServiceDate: string | null;
  notes: string | null;
  workOrders: WorkOrder[];
};

const priorityColor: Record<string, string> = {
  low: "text-paper-faint",
  medium: "text-amber",
  high: "text-rust",
  critical: "text-rust font-bold",
};

export default function AssetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"preventive" | "corrective">("corrective");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/assets/${id}`);
    if (res.ok) setAsset(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function createWorkOrder(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/assets/${id}/workorders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description: description || null, type, priority, assignedTo: assignedTo || null }),
    });
    setSaving(false);
    setTitle("");
    setDescription("");
    setAssignedTo("");
    setShowForm(false);
    load();
  }

  async function advanceStatus(wo: WorkOrder) {
    const next = wo.status === "open" ? "in_progress" : "completed";
    await fetch(`/api/workorders/${wo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  if (loading) return <p className="text-sm text-paper-dim">Loading...</p>;
  if (!asset) return <p className="text-sm text-paper-dim">Asset not found.</p>;

  return (
    <div className="space-y-6">
      <button onClick={() => router.push("/dashboard/assets")} className="btn-ghost">
        ← Back to assets
      </button>

      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono text-xs text-paper-faint">{ticketNumber(asset.id, "AST")}</p>
          <h1 className="text-3xl font-display font-bold tracking-tight mt-1">{asset.name}</h1>
          <p className="text-sm text-paper-dim mt-1">
            {asset.category} {asset.location ? `· ${asset.location}` : ""}
            {asset.serialNumber ? ` · S/N ${asset.serialNumber}` : ""}
          </p>
        </div>
        <span className="flex items-center gap-2 panel px-3 py-2">
          <span className={`status-dot ${asset.status}`} />
          <span className={asset.status === "operational" ? "text-moss" : asset.status === "down" ? "text-rust" : "text-paper-faint"}>
            {asset.status.toUpperCase()}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="panel p-4">
          <p className="text-xs uppercase tracking-wide text-paper-faint">Last Serviced</p>
          <p className="text-lg font-display font-bold mt-1">
            {asset.lastServiceDate ? formatDate(asset.lastServiceDate) : "No record"}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-xs uppercase tracking-wide text-paper-faint">Next Service Due</p>
          <p className="text-lg font-display font-bold mt-1">
            {asset.nextServiceDate ? formatDate(asset.nextServiceDate) : "Not scheduled"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold tracking-wide text-xl">Work Orders</h2>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ Open work order"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createWorkOrder} className="panel p-5 space-y-4">
          <div>
            <label className="label">Title</label>
            <input required className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Replace worn conveyor belt" />
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Type</label>
              <select className="input" value={type} onChange={(e) => setType(e.target.value as any)}>
                <option value="corrective">Corrective (repair)</option>
                <option value="preventive">Preventive</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as any)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="label">Assigned to (optional)</label>
              <input className="input" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} />
            </div>
          </div>
          {type === "corrective" && (
            <p className="text-xs text-rust">Opening a corrective work order will mark this asset as down.</p>
          )}
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Opening..." : "Open work order"}
          </button>
        </form>
      )}

      {asset.workOrders.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-paper-dim">No work orders yet for this asset.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {asset.workOrders.map((wo) => (
            <div key={wo.id} className="ticket">
              <div className="flex items-start justify-between">
                <div>
                  <p className="ticket-no">{ticketNumber(wo.id, "WO")}</p>
                  <h3 className="font-display font-bold text-lg mt-1">{wo.title}</h3>
                  {wo.description && <p className="text-sm text-paper-dim mt-1">{wo.description}</p>}
                </div>
                <span className={`text-xs font-semibold uppercase ${priorityColor[wo.priority]}`}>{wo.priority}</span>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-mono text-paper-faint">
                <span>
                  {wo.type} · opened {formatDate(wo.dateOpened)}
                  {wo.assignedTo ? ` · ${wo.assignedTo}` : ""}
                  {wo.dateCompleted ? ` · completed ${formatDate(wo.dateCompleted)}` : ""}
                </span>
                <span className="flex items-center gap-3">
                  <span className="uppercase">{wo.status.replace("_", " ")}</span>
                  {wo.status !== "completed" && (
                    <button onClick={() => advanceStatus(wo)} className="btn-ghost">
                      {wo.status === "open" ? "Start work" : "Mark complete"}
                    </button>
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
