import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

async function main() {
  const email = "demo@torque.app";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Demo account already exists — nothing to do.");
    return;
  }

  const hashed = await bcrypt.hash("password123", 10);

  const org = await prisma.organization.create({
    data: {
      name: "Demo Processing Plant",
      users: {
        create: [
          { name: "Demo Maintenance Lead", email, password: hashed, role: "admin" },
        ],
      },
      assets: {
        create: [
          {
            name: "Retort Unit 3",
            category: "Cooking equipment",
            location: "Line 2",
            serialNumber: "RT-3389",
            status: "operational",
            purchaseDate: days(-1400),
            lastServiceDate: days(-20),
            nextServiceDate: days(40),
            notes: "Steam trap rebuilt in March. Watch the door seal after every CIP cycle.",
          },
          {
            name: "Conveyor Line B",
            category: "Material handling",
            location: "Packing hall",
            serialNumber: "CVB-0071",
            status: "down",
            purchaseDate: days(-900),
            lastServiceDate: days(-64),
            nextServiceDate: days(10),
          },
          {
            name: "Cold Room Compressor",
            category: "Refrigeration",
            location: "Cold store 1",
            serialNumber: "CMP-5540",
            status: "operational",
            purchaseDate: days(-2100),
            lastServiceDate: days(-8),
            nextServiceDate: days(4),
          },
          {
            name: "Metal Detector 2",
            category: "Quality control",
            location: "Line 1 outfeed",
            serialNumber: "MD-2210",
            status: "operational",
            purchaseDate: days(-500),
            lastServiceDate: days(-35),
            nextServiceDate: days(-3),
            notes: "Calibration certificate due — overdue as of this week.",
          },
          {
            name: "Vacuum Sealer 1",
            category: "Packaging",
            location: "Packing hall",
            serialNumber: "VS-1104",
            status: "operational",
            purchaseDate: days(-720),
            lastServiceDate: days(-90),
            nextServiceDate: days(21),
          },
          {
            name: "Forklift 04",
            category: "Vehicles",
            location: "Warehouse",
            serialNumber: "FL-0004",
            status: "retired",
            purchaseDate: days(-3600),
            lastServiceDate: days(-300),
          },
        ],
      },
      parts: {
        create: [
          { name: "Conveyor belt roller bearing", sku: "BRG-204", quantityOnHand: 4, reorderLevel: 5, unitCost: 18.5 },
          { name: "Retort door gasket", sku: "GSK-RT3", quantityOnHand: 12, reorderLevel: 4, unitCost: 42 },
          { name: "Compressor oil (5L)", sku: "OIL-C5", quantityOnHand: 2, reorderLevel: 3, unitCost: 96.4 },
          { name: "Drive chain link", sku: "CHN-118", quantityOnHand: 40, reorderLevel: 10, unitCost: 3.2 },
          { name: "Vacuum sealer element", sku: "VSE-880", quantityOnHand: 7, reorderLevel: 2, unitCost: 27.9 },
        ],
      },
    },
    include: { assets: true, parts: true },
  });

  const asset = (name: string) => org.assets.find((a) => a.name === name)!;
  const part = (sku: string) => org.parts.find((p) => p.sku === sku)!;

  await prisma.workOrder.createMany({
    data: [
      {
        assetId: asset("Conveyor Line B").id,
        title: "Belt tracking off-centre, causing jams",
        description: "Reported by packing line supervisor. Belt drifts right after ~2 hours of runtime.",
        type: "corrective",
        priority: "high",
        status: "in_progress",
        assignedTo: "Maintenance Team",
        dateOpened: days(-2),
      },
      {
        assetId: asset("Cold Room Compressor").id,
        title: "Quarterly compressor service",
        description: "Oil change, filter swap, pressure check.",
        type: "preventive",
        priority: "medium",
        status: "open",
        assignedTo: "T. Nkosi",
        dateOpened: days(-1),
      },
      {
        assetId: asset("Metal Detector 2").id,
        title: "Recalibrate and reissue certificate",
        type: "preventive",
        priority: "critical",
        status: "open",
        assignedTo: "QC / External",
        dateOpened: days(-4),
      },
      {
        assetId: asset("Retort Unit 3").id,
        title: "Replace door seal",
        description: "Seal weeping during cook cycle.",
        type: "corrective",
        priority: "high",
        status: "completed",
        assignedTo: "Maintenance Team",
        cost: 84,
        dateOpened: days(-22),
        dateCompleted: days(-20),
      },
      {
        assetId: asset("Vacuum Sealer 1").id,
        title: "Sealing element replacement",
        type: "corrective",
        priority: "medium",
        status: "completed",
        assignedTo: "S. Dube",
        cost: 27.9,
        dateOpened: days(-92),
        dateCompleted: days(-90),
      },
      {
        assetId: asset("Conveyor Line B").id,
        title: "Annual gearbox inspection",
        type: "preventive",
        priority: "low",
        status: "completed",
        assignedTo: "Maintenance Team",
        cost: 310,
        dateOpened: days(-66),
        dateCompleted: days(-64),
      },
    ],
  });

  await prisma.partLog.createMany({
    data: [
      { partItemId: part("GSK-RT3").id, date: days(-20), changeQty: -1, reason: "Retort Unit 3 door seal" },
      { partItemId: part("VSE-880").id, date: days(-90), changeQty: -1, reason: "Vacuum Sealer 1 element" },
      { partItemId: part("BRG-204").id, date: days(-64), changeQty: -2, reason: "Conveyor Line B gearbox service" },
      { partItemId: part("BRG-204").id, date: days(-30), changeQty: 6, reason: "Restock — supplier delivery" },
      { partItemId: part("OIL-C5").id, date: days(-8), changeQty: -1, reason: "Compressor oil change" },
    ],
  });

  console.log(`Seeded demo org ${org.id}.`);
  console.log(`Log in with ${email} / password123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
