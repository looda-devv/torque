"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate, ticketNumber } from "@/lib/utils";

type WorkOrder = {
  id: string;
  title: string;
  type: string;
  priority: string;
  status: string;
  assignedTo: string | null;
  dateOpened: string;
  dateCompleted: string | null;
  asset: { name: string };
  assetId: string;
};

const priorityColor: Record<string, string> = {
  low: "text-paper-faint",
  medium: "text-amber",
  high: "text-rust",
  critical: "text-rust font-bold",
};

export default function WorkOrdersPage() {
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "open" | "in_progress" | "completed">("all");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/workorders");
    setOrders(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function advanceStatus(wo: WorkOrder) {
    const next = wo.status === "open" ? "in_progress" : "completed";
    await fetch(`/api/workorders/${wo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight">Work Orders</h1>
        <p className="text-sm text-paper-dim mt-1">Every ticket, across every asset.</p>
      </div>

      <div className="flex gap-2">
        {(["all", "open", "in_progress", "completed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wide transition ${
              filter === f ? "bg-amber text-ink" : "border border-ink-line text-paper-dim hover:text-paper"
            }`}
          >
            {f.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-paper-dim">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-paper-dim">No work orders match this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((wo) => (
            <div key={wo.id} className="panel p-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-paper-faint">{ticketNumber(wo.id, "WO")}</p>
                <p className="font-medium mt-0.5">
                  {wo.title} ·{" "}
                  <Link href={`/dashboard/assets/${wo.assetId}`} className="text-amber hover:underline">
                    {wo.asset.name}
                  </Link>
                </p>
                <p className="text-xs font-mono text-paper-faint mt-1">
                  {wo.type} · opened {formatDate(wo.dateOpened)}
                  {wo.assignedTo ? ` · ${wo.assignedTo}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className={`text-xs font-semibold uppercase ${priorityColor[wo.priority]}`}>{wo.priority}</span>
                <span className="text-xs uppercase text-paper-dim w-24 text-right">{wo.status.replace("_", " ")}</span>
                {wo.status !== "completed" && (
                  <button onClick={() => advanceStatus(wo)} className="btn-ghost">
                    {wo.status === "open" ? "Start" : "Complete"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
