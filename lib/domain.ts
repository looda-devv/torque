import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Enums — single source of truth, shared by API validation and the UI */
/* ------------------------------------------------------------------ */

export const ASSET_STATUSES = ["operational", "down", "retired"] as const;
export const WO_STATUSES = ["open", "in_progress", "completed"] as const;
export const WO_TYPES = ["preventive", "corrective"] as const;
export const WO_PRIORITIES = ["low", "medium", "high", "critical"] as const;

export type AssetStatus = (typeof ASSET_STATUSES)[number];
export type WorkOrderStatus = (typeof WO_STATUSES)[number];
export type WorkOrderType = (typeof WO_TYPES)[number];
export type WorkOrderPriority = (typeof WO_PRIORITIES)[number];

export const assetStatusSchema = z.enum(ASSET_STATUSES);
export const woStatusSchema = z.enum(WO_STATUSES);
export const woTypeSchema = z.enum(WO_TYPES);
export const woPrioritySchema = z.enum(WO_PRIORITIES);

/* ------------------------------------------------------------------ */
/* Ordering                                                            */
/*                                                                     */
/* These live in code rather than in an `orderBy` clause because both  */
/* priority and status are stored as free-text strings — sorting them  */
/* in the database sorts them alphabetically, which puts "critical"    */
/* before "high" and "completed" before "open". Rank explicitly.       */
/* ------------------------------------------------------------------ */

export const PRIORITY_RANK: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const WO_STATUS_RANK: Record<string, number> = {
  in_progress: 0,
  open: 1,
  completed: 2,
};

export const ASSET_STATUS_RANK: Record<string, number> = {
  down: 0,
  operational: 1,
  retired: 2,
};

const rank = (table: Record<string, number>, key: string) =>
  key in table ? table[key] : Number.MAX_SAFE_INTEGER;

/**
 * Most urgent first.
 *
 * Unfinished work always outranks completed work; within that, priority
 * dominates, so a critical ticket nobody has touched still sits above a low
 * one already in progress. Status only breaks ties between equal priorities
 * (work underway first), and the newest ticket wins the last tie.
 */
export function sortWorkOrders<
  T extends { status: string; priority: string; dateOpened: string | Date }
>(orders: T[]): T[] {
  const isDone = (status: string) => (status === "completed" ? 1 : 0);

  return [...orders].sort((a, b) => {
    const byDone = isDone(a.status) - isDone(b.status);
    if (byDone !== 0) return byDone;
    const byPriority = rank(PRIORITY_RANK, a.priority) - rank(PRIORITY_RANK, b.priority);
    if (byPriority !== 0) return byPriority;
    const byStatus = rank(WO_STATUS_RANK, a.status) - rank(WO_STATUS_RANK, b.status);
    if (byStatus !== 0) return byStatus;
    return new Date(b.dateOpened).getTime() - new Date(a.dateOpened).getTime();
  });
}

/** Assets needing attention first. */
export function sortAssets<T extends { status: string; name: string }>(assets: T[]): T[] {
  return [...assets].sort((a, b) => {
    const byStatus = rank(ASSET_STATUS_RANK, a.status) - rank(ASSET_STATUS_RANK, b.status);
    if (byStatus !== 0) return byStatus;
    return a.name.localeCompare(b.name);
  });
}

/* ------------------------------------------------------------------ */
/* Derived asset status                                                */
/*                                                                     */
/* An asset is down whenever it has at least one unfinished corrective */
/* work order against it — never because a single ticket was toggled.  */
/* Retired is a deliberate, manual state and always wins.              */
/* ------------------------------------------------------------------ */

export function deriveAssetStatus(
  currentStatus: string,
  workOrders: { type: string; status: string }[]
): AssetStatus {
  if (currentStatus === "retired") return "retired";
  const blocked = workOrders.some(
    (wo) => wo.type === "corrective" && wo.status !== "completed"
  );
  return blocked ? "down" : "operational";
}

/* ------------------------------------------------------------------ */
/* Validation helpers                                                  */
/* ------------------------------------------------------------------ */

/**
 * A date the browser's <input type="date"> or a full ISO string can produce.
 * Rejects strings that parse to `Invalid Date`, which would otherwise reach
 * Prisma and surface as an opaque 500.
 */
export const dateStringSchema = z
  .string()
  .refine((s) => !Number.isNaN(new Date(s).getTime()), { message: "Invalid date" });

/** Trims, then treats an empty string the same as an omitted field. */
export const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => {
      const trimmed = v?.trim();
      return trimmed ? trimmed : null;
    });

export const optionalDate = dateStringSchema
  .optional()
  .nullable()
  .or(z.literal(""))
  .transform((v) => (v ? new Date(v) : null));

/** First readable message out of a ZodError. */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid input";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}
