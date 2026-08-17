import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  name: z.string().min(1).max(150),
  category: z.string().min(1).max(100),
  location: z.string().max(150).optional().nullable(),
  serialNumber: z.string().max(100).optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  nextServiceDate: z.string().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const assets = await prisma.asset.findMany({
    where: { orgId: session.user.orgId },
    orderBy: { createdAt: "desc" },
    include: {
      workOrders: { where: { status: { not: "completed" } }, select: { id: true } },
    },
  });
  return NextResponse.json(assets);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }
  const { name, category, location, serialNumber, purchaseDate, nextServiceDate, notes } = parsed.data;

  const asset = await prisma.asset.create({
    data: {
      orgId: session.user.orgId,
      name,
      category,
      location: location || null,
      serialNumber: serialNumber || null,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
      nextServiceDate: nextServiceDate ? new Date(nextServiceDate) : null,
      notes: notes || null,
    },
  });
  return NextResponse.json(asset, { status: 201 });
}
