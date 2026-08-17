import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  date: z.string(),
  changeQty: z.number().int(),
  reason: z.string().max(200).optional().nullable(),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const part = await prisma.partItem.findUnique({ where: { id: params.id } });
  if (!part || part.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }
  const { date, changeQty, reason } = parsed.data;

  const [log] = await prisma.$transaction([
    prisma.partLog.create({
      data: { partItemId: params.id, date: new Date(date), changeQty, reason: reason || null },
    }),
    prisma.partItem.update({
      where: { id: params.id },
      data: { quantityOnHand: { increment: changeQty } },
    }),
  ]);

  return NextResponse.json(log, { status: 201 });
}
