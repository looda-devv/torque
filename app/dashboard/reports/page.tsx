import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ReportsPage() {
  const session = await getServerSession(authOptions);
  const orgId = session!.user.orgId;

  const [assetCount, workOrderCount, partCount] = await Promise.all([
    prisma.asset.count({ where: { orgId } }),
    prisma.workOrder.count({ where: { asset: { orgId } } }),
    prisma.partItem.count({ where: { orgId } }),
  ]);

  const reports = [
    { type: "assets", label: "Asset Register", count: assetCount, desc: "Every asset with category, location, and service dates." },
    { type: "workorders", label: "Work Order History", count: workOrderCount, desc: "All tickets with priority, cost, and completion dates." },
    { type: "parts", label: "Parts Inventory", count: partCount, desc: "Current stock levels and reorder thresholds." },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight">Reports</h1>
        <p className="text-sm text-paper-dim mt-1">Export records as CSV for audits and management review.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {reports.map((r) => (
          <div key={r.type} className="panel p-5 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold tracking-wide">{r.label}</h3>
              <p className="text-sm text-paper-dim mt-1">{r.desc}</p>
              <p className="text-xs font-mono text-paper-faint mt-2">{r.count} records</p>
            </div>
            <a href={`/api/reports/${r.type}`} className="btn-secondary shrink-0" download>
              Download CSV
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
