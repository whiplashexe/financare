import { pgEnum } from "drizzle-orm/pg-core";

export const transactionTypeEnum = pgEnum("transaction_type", [
  "INCOME",
  "OUTCOME",
  "TRANSFER",
]);

export const transactionItemKindEnum = pgEnum("transaction_item_kind", [
  "ITEM",
  "TAX",
  "SERVICE",
]);
