import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deriveAssetStatus,
  firstIssue,
  optionalDate,
  optionalText,
  sortWorkOrders,
} from "@/lib/domain";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({
    where: { id: params.id },
    include: { workOrders: true },
  });
  if (!asset || asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ...asset, workOrders: sortWorkOrders(asset.workOrders) });
}

const patchSchema = z
  .object({
    // Status here is a deliberate human decision: retire a machine, or bring a
    // retired one back. "down" is never set by hand — it is derived from open
    // corrective work orders, so allowing it here would let the two disagree.
    status: z.enum(["operational", "retired"]).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    location: optionalText(150).optional(),
    serialNumber: optionalText(100).optional(),
    nextServiceDate: optionalDate.optional(),
    notes: optionalText(1000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({
    where: { id: params.id },
    include: { workOrders: { select: { type: true, status: true } } },
  });
  if (!asset || asset.orgId !== session.user.orgId) {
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

  const data: Record<string, unknown> = { ...parsed.data };

  if (parsed.data.status === "operational") {
    // Un-retiring must not paper over live faults: re-derive from the tickets.
    data.status = deriveAssetStatus("operational", asset.workOrders);
  }

  const updated = await prisma.asset.update({ where: { id: params.id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({ where: { id: params.id } });
  if (!asset || asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.asset.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
