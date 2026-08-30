import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/ui/PageHeader";
import { CountUp } from "@/components/ui/Motion";
import { IconAsset, IconDownload, IconParts, IconTicket } from "@/components/ui/Icons";

export default async function ReportsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  const [assetCount, workOrderCount, partCount] = await Promise.all([
    prisma.asset.count({ where: { orgId } }),
    prisma.workOrder.count({ where: { asset: { orgId } } }),
    prisma.partItem.count({ where: { orgId } }),
  ]);

  const reports = [
    {
      type: "assets",
      label: "Asset Register",
      count: assetCount,
      icon: <IconAsset />,
      desc: "Every asset with its ID, category, location, status and service dates.",
      columns: "asset ID · name · category · location · serial · status · service dates · notes",
    },
    {
      type: "workorders",
      label: "Work Order History",
      count: workOrderCount,
      icon: <IconTicket />,
      desc: "All tickets with priority, assignee, cost and completion dates.",
      columns: "ticket · asset · title · type · priority · status · assignee · cost · dates",
    },
    {
      type: "parts",
      label: "Parts Inventory",
      count: partCount,
      icon: <IconParts />,
      desc: "Current stock levels, reorder thresholds and unit costs.",
      columns: "name · SKU · on hand · reorder level · unit cost · status",
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Exports"
        title="Reports"
        subtitle="Download your records as CSV for audits, insurance and management review."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {reports.map((r, i) => (
          <article
            key={r.type}
            className="panel-interactive panel-crest reveal group flex flex-col overflow-hidden p-6"
            style={{ "--d": `${60 + i * 90}ms` } as React.CSSProperties}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-edge-lit bg-raised text-signal transition-all duration-300 group-hover:border-signal/40 group-hover:bg-signal/10 group-hover:shadow-glow-signal">
              {r.icon}
            </span>

            <h2 className="mt-4 font-display text-lg font-semibold">{r.label}</h2>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-fg-dim">{r.desc}</p>

            <p className="mt-4 font-mono text-[10px] leading-relaxed tracking-wide text-fg-faint">
              {r.columns}
            </p>

            <div className="mt-5 flex items-center justify-between border-t border-edge pt-4">
              <p className="font-display text-2xl font-semibold tabular-nums">
                <CountUp value={r.count} />
                <span className="ml-1.5 font-mono text-[10px] uppercase tracking-wider text-fg-faint">
                  records
                </span>
              </p>
              <a
                href={`/api/reports/${r.type}`}
                download
                className="btn-secondary btn-sm shrink-0"
                aria-disabled={r.count === 0}
              >
                <IconDownload className="h-3.5 w-3.5" />
                CSV
              </a>
            </div>
          </article>
        ))}
      </div>

      <p
        className="reveal text-xs text-fg-faint"
        style={{ "--d": "360ms" } as React.CSSProperties}
      >
        Exports are UTF-8 encoded with a byte-order mark, so accented names open correctly in
        Excel. Only records belonging to {session.user.orgName} are included.
      </p>
    </div>
  );
}
