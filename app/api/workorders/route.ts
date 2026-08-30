import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sortWorkOrders } from "@/lib/domain";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workOrders = await prisma.workOrder.findMany({
    where: { asset: { orgId: session.user.orgId } },
    include: { asset: { select: { name: true } } },
  });

  // Ranked in code: ordering these columns in SQL sorts the stored strings
  // alphabetically, which surfaces completed tickets above open ones.
  return NextResponse.json(sortWorkOrders(workOrders));
}
