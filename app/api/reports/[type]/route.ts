import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toCSV, ticketNumber } from "@/lib/utils";
import { sortAssets, sortWorkOrders } from "@/lib/domain";

const REPORT_TYPES = ["assets", "workorders", "parts"] as const;
type ReportType = (typeof REPORT_TYPES)[number];

function isReportType(value: string): value is ReportType {
  return (REPORT_TYPES as readonly string[]).includes(value);
}

export async function GET(req: Request, { params }: { params: { type: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isReportType(params.type)) {
    return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
  }
  const orgId = session.user.orgId;

  let rows: Record<string, unknown>[] = [];
  let filename = "export.csv";

  if (params.type === "assets") {
    const assets = await prisma.asset.findMany({ where: { orgId } });
    rows = sortAssets(assets).map((a) => ({
      assetId: ticketNumber(a.id, "AST"),
      name: a.name,
      category: a.category,
      location: a.location || "",
      serialNumber: a.serialNumber || "",
      status: a.status,
      purchaseDate: a.purchaseDate ? a.purchaseDate.toISOString().slice(0, 10) : "",
      lastServiceDate: a.lastServiceDate ? a.lastServiceDate.toISOString().slice(0, 10) : "",
      nextServiceDate: a.nextServiceDate ? a.nextServiceDate.toISOString().slice(0, 10) : "",
      notes: a.notes || "",
    }));
    filename = "asset-register.csv";
  } else if (params.type === "workorders") {
    const items = await prisma.workOrder.findMany({
      where: { asset: { orgId } },
      include: { asset: true },
    });
    rows = sortWorkOrders(items).map((w) => ({
      workOrder: ticketNumber(w.id, "WO"),
      asset: w.asset.name,
      title: w.title,
      type: w.type,
      priority: w.priority,
      status: w.status,
      assignedTo: w.assignedTo || "",
      cost: w.cost ?? "",
      dateOpened: w.dateOpened.toISOString().slice(0, 10),
      dateCompleted: w.dateCompleted ? w.dateCompleted.toISOString().slice(0, 10) : "",
    }));
    filename = "work-orders.csv";
  } else {
    const items = await prisma.partItem.findMany({ where: { orgId }, orderBy: { name: "asc" } });
    rows = items.map((p) => ({
      name: p.name,
      sku: p.sku || "",
      quantityOnHand: p.quantityOnHand,
      reorderLevel: p.reorderLevel,
      unitCost: p.unitCost ?? "",
      status: p.quantityOnHand <= p.reorderLevel ? "low" : "ok",
    }));
    filename = "parts-inventory.csv";
  }

  // A leading BOM so Excel opens the file as UTF-8 rather than mangling
  // accented part names and asset locations.
  const csv = "﻿" + toCSV(rows);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
