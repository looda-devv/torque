import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dateStringSchema, firstIssue, optionalText } from "@/lib/domain";

const schema = z.object({
  date: dateStringSchema,
  changeQty: z.number().int().refine((n) => n !== 0, { message: "Quantity must not be zero" }),
  reason: optionalText(200),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const part = await prisma.partItem.findUnique({ where: { id: params.id } });
  if (!part || part.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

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
  const { date, changeQty, reason } = parsed.data;

  if (part.quantityOnHand + changeQty < 0) {
    return NextResponse.json(
      {
        error: `Only ${part.quantityOnHand} in stock — cannot log usage of ${Math.abs(changeQty)}.`,
      },
      { status: 409 }
    );
  }

  try {
    const [log] = await prisma.$transaction([
      prisma.partLog.create({
        data: { partItemId: params.id, date: new Date(date), changeQty, reason },
      }),
      // The `quantityOnHand` guard is repeated in the WHERE clause so two
      // technicians logging usage at the same moment cannot drive stock
      // negative between the check above and this write.
      prisma.partItem.update({
        where: { id: params.id, quantityOnHand: { gte: -changeQty } },
        data: { quantityOnHand: { increment: changeQty } },
      }),
    ]);
    return NextResponse.json(log, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Stock changed while saving. Reload and try again." },
      { status: 409 }
    );
  }
}
