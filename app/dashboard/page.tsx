import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cx, formatDate, relativeDays, ticketNumber } from "@/lib/utils";
import { daysUntil } from "@/lib/utils";
import { sortAssets, sortWorkOrders } from "@/lib/domain";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { BarSeries, GaugeRing } from "@/components/ui/Motion";
import { EmptyState } from "@/components/ui/Feedback";
import { PriorityTag, assetToneFor } from "@/components/ui/Status";
import {
  IconAlert,
  IconArrowRight,
  IconAsset,
  IconClock,
  IconParts,
  IconTicket,
} from "@/components/ui/Icons";

/** Counts of work orders opened in each of the last six months, oldest first. */
function monthlyTrend(orders: { dateOpened: Date }[]) {
  const now = new Date();
  const buckets: { label: string; value: number; key: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-ZA", { month: "short" }),
      value: 0,
    });
  }
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  for (const o of orders) {
    const d = new Date(o.dateOpened);
    const slot = index.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (slot !== undefined) buckets[slot].value++;
  }
  return buckets;
}

export default async function DashboardHome() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  const [assets, allWorkOrders, parts] = await Promise.all([
    prisma.asset.findMany({ where: { orgId } }),
    prisma.workOrder.findMany({
      where: { asset: { orgId } },
      include: { asset: { select: { name: true } } },
    }),
    prisma.partItem.findMany({ where: { orgId } }),
  ]);

  const openWorkOrders = sortWorkOrders(allWorkOrders.filter((w) => w.status !== "completed"));
  const down = assets.filter((a) => a.status === "down");
  const operational = assets.filter((a) => a.status === "operational");
  const active = assets.filter((a) => a.status !== "retired");
  const lowStock = parts.filter((p) => p.quantityOnHand <= p.reorderLevel);

  const serviceDue = assets
    .filter((a) => a.status !== "retired" && a.nextServiceDate)
    .map((a) => ({ ...a, inDays: daysUntil(a.nextServiceDate!) }))
    .filter((a) => a.inDays <= 14)
    .sort((a, b) => a.inDays - b.inDays);

  const readiness = active.length ? Math.round((operational.length / active.length) * 100) : 100;
  const board = sortAssets(assets).slice(0, 7);
  const trend = monthlyTrend(allWorkOrders);

  const firstName = (session.user.name ?? "").split(" ")[0] || "there";

  if (assets.length === 0 && parts.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader
          eyebrow="Overview"
          title={`Welcome, ${firstName}.`}
          subtitle="Nothing is being tracked yet. Register your first machine and Torque starts keeping the record for you."
        />
        <div className="reveal" style={{ "--d": "120ms" } as React.CSSProperties}>
          <EmptyState
            icon={<IconAsset />}
            title="Your register is empty"
            body="Add a piece of equipment — its category, location and next service date — and the status board comes alive."
            action={
              <Link href="/dashboard/assets" className="btn-primary group">
                Register your first asset
                <IconArrowRight className="nudge-x h-4 w-4" />
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}.`}
        subtitle="Your maintenance operation, as it stands right now."
      />

      {/* ------------------------- Stat row ------------------------- */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Operational"
          value={operational.length}
          tone="signal"
          icon={<IconAsset />}
          href="/dashboard/assets"
          delay={40}
        />
        <StatCard
          label="Assets down"
          value={down.length}
          tone={down.length > 0 ? "alert" : "signal"}
          icon={<IconAlert />}
          href="/dashboard/assets"
          hint={down.length > 0 ? down.map((a) => a.name).join(", ") : undefined}
          delay={110}
        />
        <StatCard
          label="Open work orders"
          value={openWorkOrders.length}
          tone={openWorkOrders.length > 0 ? "warn" : "signal"}
          icon={<IconTicket />}
          href="/dashboard/workorders"
          delay={180}
        />
        <StatCard
          label="Parts to reorder"
          value={lowStock.length}
          tone={lowStock.length > 0 ? "warn" : "signal"}
          icon={<IconParts />}
          href="/dashboard/parts"
          delay={250}
        />
      </section>

      {/* --------------------- Readiness + trend -------------------- */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div
          className="panel reveal flex flex-col items-center justify-center p-6"
          style={{ "--d": "300ms" } as React.CSSProperties}
        >
          <p className="eyebrow-muted self-start">Fleet readiness</p>
          <div className="my-5">
            <GaugeRing
              value={operational.length}
              max={Math.max(1, active.length)}
              tone={readiness >= 90 ? "signal" : readiness >= 60 ? "warn" : "alert"}
              label={`${readiness}%`}
              caption="ready"
            />
          </div>
          <p className="text-center text-sm text-fg-dim">
            <span className="font-semibold text-fg">{operational.length}</span> of{" "}
            <span className="font-semibold text-fg">{active.length}</span> active assets are
            running.
          </p>
        </div>

        <div
          className="panel reveal p-6"
          style={{ "--d": "360ms" } as React.CSSProperties}
        >
          <div className="flex items-baseline justify-between">
            <p className="eyebrow-muted">Work orders opened</p>
            <p className="data text-fg-faint">last 6 months</p>
          </div>
          <div className="mt-6">
            <BarSeries data={trend} tone="flux" />
          </div>
        </div>
      </section>

      {/* ------------------------ Status board ---------------------- */}
      <section className="panel reveal overflow-hidden" style={{ "--d": "420ms" } as React.CSSProperties}>
        <div className="flex items-center justify-between border-b border-edge px-4 py-3.5">
          <span className="eyebrow">Asset Status Board</span>
          <Link href="/dashboard/assets" className="btn-ghost group">
            View all
            <IconArrowRight className="nudge-x h-3 w-3" />
          </Link>
        </div>
        {board.map((a, i) => {
          const tone = assetToneFor(a.status);
          return (
            <Link
              key={a.id}
              href={`/dashboard/assets/${a.id}`}
              data-state={a.status}
              className="board-row reveal"
              style={{ "--d": `${460 + i * 45}ms` } as React.CSSProperties}
            >
              <span
                className={cx(
                  "dot",
                  tone.dot,
                  a.status === "down" && "ring-pulse-alert rounded-full"
                )}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{a.name}</span>
                <span className="data block truncate text-fg-faint">
                  {ticketNumber(a.id, "AST")} · {a.category}
                </span>
              </span>
              <span className={cx("data shrink-0 font-semibold", tone.text)}>
                {a.status.toUpperCase()}
              </span>
            </Link>
          );
        })}
      </section>

      {/* ---------------------- Queue + service --------------------- */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel reveal overflow-hidden" style={{ "--d": "500ms" } as React.CSSProperties}>
          <div className="flex items-center justify-between border-b border-edge px-4 py-3.5">
            <h2 className="font-display text-base font-semibold">Open work orders</h2>
            <Link href="/dashboard/workorders" className="btn-ghost group">
              View all
              <IconArrowRight className="nudge-x h-3 w-3" />
            </Link>
          </div>

          {openWorkOrders.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-fg-dim">
              Nothing open. Every ticket is closed out.
            </p>
          ) : (
            <ul>
              {openWorkOrders.slice(0, 5).map((w) => (
                <li key={w.id} className="border-b border-edge/60 px-4 py-3.5 last:border-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="data text-fg-faint">{ticketNumber(w.id, "WO")}</p>
                      <p className="mt-0.5 truncate text-sm font-medium">{w.title}</p>
                      <p className="mt-1 truncate text-xs text-fg-dim">{w.asset.name}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <PriorityTag priority={w.priority} />
                      <span className="data text-fg-faint">{formatDate(w.dateOpened)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel reveal overflow-hidden" style={{ "--d": "560ms" } as React.CSSProperties}>
          <div className="flex items-center justify-between border-b border-edge px-4 py-3.5">
            <h2 className="font-display text-base font-semibold">Service window</h2>
            <span className="data text-fg-faint">next 14 days</span>
          </div>

          {serviceDue.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-fg-dim">
              Nothing due in the next two weeks.
            </p>
          ) : (
            <ul>
              {serviceDue.slice(0, 5).map((a) => {
                const overdue = a.inDays < 0;
                return (
                  <li key={a.id} className="border-b border-edge/60 last:border-0">
                    <Link
                      href={`/dashboard/assets/${a.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.028]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{a.name}</span>
                        <span className="data block text-fg-faint">{a.location || a.category}</span>
                      </span>
                      <span
                        className={cx(
                          "pill shrink-0",
                          overdue ? "pill-alert" : a.inDays <= 7 ? "pill-warn" : "pill-muted"
                        )}
                      >
                        <IconClock className="h-3 w-3" />
                        {overdue ? "Overdue" : relativeDays(a.nextServiceDate!)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* ------------------------ Low stock ------------------------- */}
      {lowStock.length > 0 && (
        <section
          className="panel reveal overflow-hidden border-warn/30 p-5"
          style={{ "--d": "620ms" } as React.CSSProperties}
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-warn/40 bg-warn/10 text-warn">
              <IconAlert />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-semibold text-warn">
                {lowStock.length} {lowStock.length === 1 ? "part is" : "parts are"} at or below
                reorder level
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {lowStock.map((p) => (
                  <span key={p.id} className="pill pill-warn">
                    {p.name} · {p.quantityOnHand}
                  </span>
                ))}
              </div>
              <Link href="/dashboard/parts" className="btn-ghost group mt-3.5">
                Manage parts inventory
                <IconArrowRight className="nudge-x h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
