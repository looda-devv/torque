import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { firstIssue, optionalText, woPrioritySchema, woTypeSchema } from "@/lib/domain";

const schema = z.object({
  title: z.string().trim().min(1).max(150),
  description: optionalText(1000),
  type: woTypeSchema,
  priority: woPrioritySchema,
  assignedTo: optionalText(100),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const asset = await prisma.asset.findUnique({ where: { id: params.id } });
  if (!asset || asset.orgId !== session.user.orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (asset.status === "retired") {
    return NextResponse.json(
      { error: "This asset is retired. Reinstate it before opening work orders." },
      { status: 409 }
    );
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
  const { title, description, type, priority, assignedTo } = parsed.data;

  const [workOrder] = await prisma.$transaction([
    prisma.workOrder.create({
      data: { assetId: params.id, title, description, type, priority, assignedTo },
    }),
    // Opening a corrective work order takes the asset down until it is closed.
    ...(type === "corrective"
      ? [prisma.asset.update({ where: { id: params.id }, data: { status: "down" } })]
      : []),
  ]);

  return NextResponse.json(workOrder, { status: 201 });
}
