import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstIssue, optionalDate, optionalText, sortAssets } from "@/lib/domain";

const createSchema = z.object({
  name: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(100),
  location: optionalText(150),
  serialNumber: optionalText(100),
  purchaseDate: optionalDate,
  nextServiceDate: optionalDate,
  notes: optionalText(1000),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const assets = await prisma.asset.findMany({
    where: { orgId: session.user.orgId },
    include: {
      workOrders: {
        where: { status: { not: "completed" } },
        select: { id: true, priority: true, type: true },
      },
    },
  });

  // Attention first: down assets, then operational, then retired.
  return NextResponse.json(sortAssets(assets));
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const asset = await prisma.asset.create({
    data: { orgId: session.user.orgId, ...parsed.data },
  });
  return NextResponse.json(asset, { status: 201 });
}
