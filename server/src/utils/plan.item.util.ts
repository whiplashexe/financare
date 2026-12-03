import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  oneTimePlanItems,
  recurringPlanItems,
} from "../db/schema/plan.items.js";
import type { ItemInput } from "../validations/transaction.validation.js";
import type { SelectExecutor } from "./transaction.util.js";

export type PlanKind = "recurring" | "one-time";

export type PlanItemRow = {
  planId: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  totalPrice: number;
  kind: "ITEM" | "TAX" | "SERVICE";
  rate: number | null;
};

type WriteExecutor = Pick<typeof db, "insert" | "delete">;

const tableOf = (kind: PlanKind) =>
  kind === "recurring" ? recurringPlanItems : oneTimePlanItems;

export const loadPlanItems = async (
  executor: SelectExecutor,
  kind: PlanKind,
  planIds: string[],
) => {
  const grouped = new Map<string, PlanItemRow[]>();
  if (planIds.length === 0) return grouped;

  const table = tableOf(kind);
  const rows: PlanItemRow[] = await executor
    .select({
      planId: table.planId,
      name: table.name,
      quantity: table.quantity,
      unit: table.unit,
      totalPrice: table.totalPrice,
      kind: table.kind,
      rate: table.rate,
    })
    .from(table)
    .where(inArray(table.planId, planIds))
    .orderBy(asc(table.position));

  for (const row of rows) {
    const list = grouped.get(row.planId) ?? [];
    list.push(row);
    grouped.set(row.planId, list);
  }
  return grouped;
};

export const replacePlanItems = async (
  executor: WriteExecutor,
  kind: PlanKind,
  planId: string,
  items: ItemInput[],
) => {
  const table = tableOf(kind);
  await executor.delete(table).where(eq(table.planId, planId));
  if (items.length === 0) return;

  await executor.insert(table).values(
    items.map((item, position) => ({
      planId,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit ?? null,
      totalPrice: item.total_price,
      kind: item.kind,
      rate: item.rate ?? null,
      position,
    })),
  );
};

export const toApiItems = (items: PlanItemRow[]) =>
  items.map((item) => ({
    name: item.name,
    quantity: item.quantity ?? 1,
    unit: item.unit,
    total_price: item.totalPrice,
    kind: item.kind,
    rate: item.rate,
  }));

export const toTransactionItems = (items: PlanItemRow[]) =>
  items.length
    ? items.map((item) => ({
        name: item.name,
        quantity: item.quantity ?? 1,
        ...(item.unit ? { unit: item.unit } : {}),
        total_price: item.totalPrice,
        kind: item.kind,
        ...(item.rate !== null ? { rate: item.rate } : {}),
      }))
    : undefined;
