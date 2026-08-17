import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const wo = await prisma.workOrder.findUnique({ where: { id: params.id }, include: { asset: true } });
  if (!wo || wo.asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const allowed: Record<string, any> = {};
  if (typeof body.status === "string") {
    allowed.status = body.status;
    if (body.status === "completed") allowed.dateCompleted = new Date();
  }
  if (typeof body.cost === "number") allowed.cost = body.cost;

  const updated = await prisma.workOrder.update({ where: { id: params.id }, data: allowed });

  // Completing the work order brings the asset back to operational and logs service date
  if (body.status === "completed") {
    await prisma.asset.update({
      where: { id: wo.assetId },
      data: { status: "operational", lastServiceDate: new Date() },
    });
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const wo = await prisma.workOrder.findUnique({ where: { id: params.id }, include: { asset: true } });
  if (!wo || wo.asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.workOrder.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
