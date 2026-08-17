import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({
    where: { id: params.id },
    include: { workOrders: { orderBy: { dateOpened: "desc" } } },
  });
  if (!asset || asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(asset);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({ where: { id: params.id } });
  if (!asset || asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const allowed: Record<string, any> = {};
  if (typeof body.status === "string") allowed.status = body.status;
  if (typeof body.nextServiceDate === "string") allowed.nextServiceDate = new Date(body.nextServiceDate);

  const updated = await prisma.asset.update({ where: { id: params.id }, data: allowed });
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
