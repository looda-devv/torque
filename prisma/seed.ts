import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@torque.app";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Demo account already exists.");
    return;
  }

  const hashed = await bcrypt.hash("password123", 10);

  const org = await prisma.organization.create({
    data: {
      name: "Demo Processing Plant",
      users: { create: { name: "Demo Maintenance Lead", email, password: hashed, role: "admin" } },
      assets: {
        create: [
          {
            name: "Retort Unit 3",
            category: "Cooking equipment",
            location: "Line 2",
            serialNumber: "RT-3389",
            status: "operational",
            lastServiceDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
            nextServiceDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
          },
          {
            name: "Conveyor Line B",
            category: "Material handling",
            location: "Packing hall",
            status: "down",
            nextServiceDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          },
        ],
      },
      parts: {
        create: [
          { name: "Conveyor belt roller bearing", sku: "BRG-204", quantityOnHand: 4, reorderLevel: 5, unitCost: 18.5 },
          { name: "Retort door gasket", sku: "GSK-RT3", quantityOnHand: 12, reorderLevel: 4, unitCost: 42 },
        ],
      },
    },
    include: { assets: true },
  });

  const conveyor = org.assets.find((a) => a.name === "Conveyor Line B")!;
  await prisma.workOrder.create({
    data: {
      assetId: conveyor.id,
      title: "Belt tracking off-center, causing jams",
      description: "Reported by packing line supervisor. Belt drifts right after ~2 hours of runtime.",
      type: "corrective",
      priority: "high",
      status: "open",
      assignedTo: "Maintenance Team",
    },
  });

  console.log(`Seeded demo org ${org.id}. Login with ${email} / password123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
