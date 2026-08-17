import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, ticketNumber } from "@/lib/utils";

export default async function DashboardHome() {
  const session = await getServerSession(authOptions);
  const orgId = session!.user.orgId;

  const [assets, openWorkOrders, lowStockParts] = await Promise.all([
    prisma.asset.findMany({ where: { orgId }, orderBy: { name: "asc" } }),
    prisma.workOrder.findMany({
      where: { asset: { orgId }, status: { not: "completed" } },
      orderBy: [{ priority: "asc" }, { dateOpened: "desc" }],
      include: { asset: { select: { name: true } } },
    }),
    prisma.partItem.findMany({ where: { orgId } }),
  ]);

  const down = assets.filter((a) => a.status === "down").length;
  const operational = assets.filter((a) => a.status === "operational").length;
  const lowStock = lowStockParts.filter((p) => p.quantityOnHand <= p.reorderLevel);

  const stats = [
    { label: "Operational Assets", value: operational },
    { label: "Assets Down", value: down },
    { label: "Open Work Orders", value: openWorkOrders.length },
    { label: "Parts Low on Stock", value: lowStock.length },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight">Overview</h1>
        <p className="text-sm text-paper-dim mt-1">Your maintenance operation, right now.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4">
            <p className="text-xs uppercase tracking-wide text-paper-faint">{s.label}</p>
            <p className="text-3xl font-display font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="panel p-5">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="eyebrow">Asset Status Board</span>
          <Link href="/dashboard/assets" className="btn-ghost">View all</Link>
        </div>
        {assets.length === 0 ? (
          <p className="text-sm text-paper-dim px-1">No assets registered yet.</p>
        ) : (
          assets.slice(0, 8).map((a) => (
            <div key={a.id} className="board-row">
              <span className="flex items-center gap-3">
                <span className={`status-dot ${a.status}`} />
                {a.name}
              </span>
              <span className="flex items-center gap-4">
                <span className="text-paper-faint">{ticketNumber(a.id, "AST")}</span>
                <span
                  className={
                    a.status === "operational" ? "text-moss" : a.status === "down" ? "text-rust" : "text-paper-faint"
                  }
                >
                  {a.status.toUpperCase()}
                </span>
              </span>
            </div>
          ))
        )}
      </div>

      <div className="panel p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold tracking-wide text-lg">Open Work Orders</h2>
          <Link href="/dashboard/workorders" className="btn-ghost">View all</Link>
        </div>
        {openWorkOrders.length === 0 ? (
          <p className="text-sm text-paper-dim">Nothing open. Every ticket is closed out.</p>
        ) : (
          <ul className="space-y-2 font-mono text-sm">
            {openWorkOrders.slice(0, 6).map((w) => (
              <li key={w.id} className="flex items-center justify-between border-b border-ink-line pb-2">
                <span>
                  <span className="text-paper-faint">{ticketNumber(w.id, "WO")}</span> — {w.title} ({w.asset.name})
                </span>
                <span className="text-paper-faint">{formatDate(w.dateOpened)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {lowStock.length > 0 && (
        <div className="panel p-5 border-rust">
          <h2 className="font-display font-bold tracking-wide text-lg text-rust">Low Stock Alert</h2>
          <p className="text-sm text-paper-dim mt-1">
            {lowStock.map((p) => p.name).join(", ")} {lowStock.length === 1 ? "is" : "are"} at or below reorder level.
          </p>
          <Link href="/dashboard/parts" className="btn-ghost mt-2 inline-block">Manage parts inventory →</Link>
        </div>
      )}
    </div>
  );
}
