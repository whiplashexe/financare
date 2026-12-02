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
import { transactionTemplates } from "./transaction.templates.js";

export const transactionTemplateItemIdSeq = pgSequence(
  "transaction_template_item_id_seq",
);

export const transactionTemplateItems = pgTable(
  "transaction_template_item",
  {
    id: varchar("id", { length: 20 })
      .primaryKey()
      .default(
        sql`prefixed_id('TPI', nextval('transaction_template_item_id_seq'))`,
      ),
    templateId: varchar("template_id", { length: 20 })
      .notNull()
      .references(() => transactionTemplates.id, { onDelete: "cascade" }),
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
    unique("transaction_template_item_position_unique").on(
      t.templateId,
      t.position,
    ),
    index("transaction_template_item_template_id_idx").on(t.templateId),
    check(
      "transaction_template_item_id_format",
      sql`${t.id} ~ '^TPI[0-9]{3,}$'`,
    ),
    check(
      "transaction_template_item_quantity_range",
      sql`${t.quantity} > 0 AND ${t.quantity} <= 9999999.999`,
    ),
    check(
      "transaction_template_item_total_price_range",
      sql`${t.totalPrice} BETWEEN 0 AND 999999999999`,
    ),
    check(
      "transaction_template_item_rate_by_kind",
      sql`(${t.kind} = 'ITEM' AND ${t.rate} IS NULL) OR (${t.kind} <> 'ITEM' AND ${t.rate} > 0 AND ${t.rate} <= 100)`,
    ),
    check(
      "transaction_template_item_position_range",
      sql`${t.position} BETWEEN 0 AND 99`,
    ),
  ],
);
