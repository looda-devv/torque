import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(1).max(150),
  sku: z.string().max(60).optional().nullable(),
  quantityOnHand: z.number().int().nonnegative(),
  reorderLevel: z.number().int().nonnegative().optional(),
  unitCost: z.number().nonnegative().optional().nullable(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parts = await prisma.partItem.findMany({
    where: { orgId: session.user.orgId },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(parts);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }
  const { name, sku, quantityOnHand, reorderLevel, unitCost } = parsed.data;

  const part = await prisma.partItem.create({
    data: {
      orgId: session.user.orgId,
      name,
      sku: sku || null,
      quantityOnHand,
      reorderLevel: reorderLevel ?? 0,
      unitCost: unitCost ?? null,
    },
  });
  return NextResponse.json(part, { status: 201 });
}
