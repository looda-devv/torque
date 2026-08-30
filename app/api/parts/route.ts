import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstIssue, optionalText } from "@/lib/domain";

const schema = z.object({
  name: z.string().trim().min(1).max(150),
  sku: optionalText(60),
  quantityOnHand: z.number().int().nonnegative().max(1_000_000),
  reorderLevel: z.number().int().nonnegative().max(1_000_000).optional(),
  unitCost: z.number().nonnegative().max(1_000_000_000).optional().nullable(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parts = await prisma.partItem.findMany({
    where: { orgId: session.user.orgId },
    orderBy: { name: "asc" },
    include: { logs: { orderBy: { date: "desc" }, take: 8 } },
  });
  return NextResponse.json(parts);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }
  const { name, sku, quantityOnHand, reorderLevel, unitCost } = parsed.data;

  const part = await prisma.partItem.create({
    data: {
      orgId: session.user.orgId,
      name,
      sku,
      quantityOnHand,
      reorderLevel: reorderLevel ?? 0,
      unitCost: unitCost ?? null,
    },
    include: { logs: true },
  });
  return NextResponse.json(part, { status: 201 });
}
