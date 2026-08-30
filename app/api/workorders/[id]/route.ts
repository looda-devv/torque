import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deriveAssetStatus, firstIssue, woStatusSchema } from "@/lib/domain";

const patchSchema = z
  .object({
    status: woStatusSchema.optional(),
    cost: z.number().nonnegative().max(1_000_000_000).nullable().optional(),
    assignedTo: z.string().max(100).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const wo = await prisma.workOrder.findUnique({
    where: { id: params.id },
    include: { asset: true },
  });
  if (!wo || wo.asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }
  const { status, cost, assignedTo } = parsed.data;

  const data: Record<string, unknown> = {};
  if (status !== undefined) {
    data.status = status;
    // Only stamp a completion time on the transition into "completed", and
    // clear it if the ticket is reopened, so the field never contradicts status.
    data.dateCompleted = status === "completed" ? wo.dateCompleted ?? new Date() : null;
  }
  if (cost !== undefined) data.cost = cost;
  if (assignedTo !== undefined) data.assignedTo = assignedTo?.trim() || null;

  const updated = await prisma.workOrder.update({ where: { id: params.id }, data });

  await syncAssetStatus(wo.assetId, status === "completed");

  return NextResponse.json(updated);
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const wo = await prisma.workOrder.findUnique({
    where: { id: params.id },
    include: { asset: { select: { orgId: true } } },
  });
  if (!wo || wo.asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.workOrder.delete({ where: { id: params.id } });

  // Deleting the ticket that was holding an asset down must release it.
  await syncAssetStatus(wo.assetId, false);

  return NextResponse.json({ ok: true });
}

/**
 * Recomputes an asset's status from the full set of work orders against it.
 *
 * The previous implementation flipped the asset to "operational" whenever any
 * work order was completed. That was wrong three ways: it revived retired
 * assets, it cleared the "down" flag while other corrective tickets were still
 * open, and completing a purely preventive ticket claimed the machine had been
 * repaired. Deriving from history keeps status honest in every case.
 */
async function syncAssetStatus(assetId: string, didComplete: boolean) {
  const asset = await prisma.asset.findUnique({
    where: { id: assetId },
    include: { workOrders: { select: { type: true, status: true } } },
  });
  if (!asset) return;

  const nextStatus = deriveAssetStatus(asset.status, asset.workOrders);

  const data: Record<string, unknown> = {};
  if (nextStatus !== asset.status) data.status = nextStatus;
  if (didComplete) data.lastServiceDate = new Date();
  if (Object.keys(data).length === 0) return;

  await prisma.asset.update({ where: { id: assetId }, data });
}
