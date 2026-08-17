import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  title: z.string().min(1).max(150),
  description: z.string().max(1000).optional().nullable(),
  type: z.enum(["preventive", "corrective"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  assignedTo: z.string().max(100).optional().nullable(),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({ where: { id: params.id } });
  if (!asset || asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }
  const { title, description, type, priority, assignedTo } = parsed.data;

  const [workOrder] = await prisma.$transaction([
    prisma.workOrder.create({
      data: {
        assetId: params.id,
        title,
        description: description || null,
        type,
        priority,
        assignedTo: assignedTo || null,
      },
    }),
    // Opening a corrective work order marks the asset down until it's completed
    ...(type === "corrective"
      ? [prisma.asset.update({ where: { id: params.id }, data: { status: "down" } })]
      : []),
  ]);

  return NextResponse.json(workOrder, { status: 201 });
}
