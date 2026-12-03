import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  numeric,
  pgSequence,
  pgTable,
  smallint,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";
import { transactionItemKindEnum } from "./enum.js";
import { oneTimePlans } from "./one.time.plans.js";
import { recurringPlans } from "./recurring.plans.js";

export const recurringPlanItemIdSeq = pgSequence("recurring_plan_item_id_seq");
export const oneTimePlanItemIdSeq = pgSequence("one_time_plan_item_id_seq");

export const recurringPlanItems = pgTable(
  "recurring_plan_item",
  {
    id: varchar("id", { length: 20 })
      .primaryKey()
      .default(sql`prefixed_id('RPI', nextval('recurring_plan_item_id_seq'))`),
    planId: varchar("plan_id", { length: 20 })
      .notNull()
      .references(() => recurringPlans.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 150 }).notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3, mode: "number" }),
    unit: varchar("unit", { length: 20 }),
    totalPrice: bigint("total_price", { mode: "number" }).notNull(),
    kind: transactionItemKindEnum("kind").notNull().default("ITEM"),
    rate: numeric("rate", { precision: 5, scale: 2, mode: "number" }),
    position: smallint("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("recurring_plan_item_position_unique").on(t.planId, t.position),
    index("recurring_plan_item_plan_id_idx").on(t.planId),
    check("recurring_plan_item_id_format", sql`${t.id} ~ '^RPI[0-9]{3,}$'`),
    check(
      "recurring_plan_item_quantity_range",
      sql`${t.quantity} > 0 AND ${t.quantity} <= 9999999.999`,
    ),
    check(
      "recurring_plan_item_total_price_range",
      sql`${t.totalPrice} BETWEEN 0 AND 999999999999`,
    ),
    check(
      "recurring_plan_item_rate_by_kind",
      sql`(${t.kind} = 'ITEM' AND ${t.rate} IS NULL) OR (${t.kind} <> 'ITEM' AND ${t.rate} > 0 AND ${t.rate} <= 100)`,
    ),
    check(
      "recurring_plan_item_position_range",
      sql`${t.position} BETWEEN 0 AND 99`,
    ),
  ],
);

export const oneTimePlanItems = pgTable(
  "one_time_plan_item",
  {
    id: varchar("id", { length: 20 })
      .primaryKey()
      .default(sql`prefixed_id('OPI', nextval('one_time_plan_item_id_seq'))`),
    planId: varchar("plan_id", { length: 20 })
      .notNull()
      .references(() => oneTimePlans.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 150 }).notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3, mode: "number" }),
    unit: varchar("unit", { length: 20 }),
    totalPrice: bigint("total_price", { mode: "number" }).notNull(),
    kind: transactionItemKindEnum("kind").notNull().default("ITEM"),
    rate: numeric("rate", { precision: 5, scale: 2, mode: "number" }),
    position: smallint("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("one_time_plan_item_position_unique").on(t.planId, t.position),
    index("one_time_plan_item_plan_id_idx").on(t.planId),
    check("one_time_plan_item_id_format", sql`${t.id} ~ '^OPI[0-9]{3,}$'`),
    check(
      "one_time_plan_item_quantity_range",
      sql`${t.quantity} > 0 AND ${t.quantity} <= 9999999.999`,
    ),
    check(
      "one_time_plan_item_total_price_range",
      sql`${t.totalPrice} BETWEEN 0 AND 999999999999`,
    ),
    check(
      "one_time_plan_item_rate_by_kind",
      sql`(${t.kind} = 'ITEM' AND ${t.rate} IS NULL) OR (${t.kind} <> 'ITEM' AND ${t.rate} > 0 AND ${t.rate} <= 100)`,
    ),
    check(
      "one_time_plan_item_position_range",
      sql`${t.position} BETWEEN 0 AND 99`,
    ),
  ],
);
