import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workOrders = await prisma.workOrder.findMany({
    where: { asset: { orgId: session.user.orgId } },
    orderBy: [{ status: "asc" }, { dateOpened: "desc" }],
    include: { asset: { select: { name: true } } },
  });
  return NextResponse.json(workOrders);
}
