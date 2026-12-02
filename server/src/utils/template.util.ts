import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { accounts } from "../db/schema/accounts.js";
import { categories } from "../db/schema/categories.js";
import { transactionTemplateItems } from "../db/schema/transaction.template.items.js";
import { transactionTemplates } from "../db/schema/transaction.templates.js";
import {
  ACCOUNT_MESSAGE,
  TEMPLATE_MESSAGE,
} from "../constants/response.message.js";
import type { ItemInput } from "../validations/transaction.validation.js";
import { ApiError } from "./api.error.util.js";
import type { SelectExecutor } from "./transaction.util.js";

export type TemplateType = "INCOME" | "OUTCOME" | "TRANSFER";

export const templateColumns = {
  id: transactionTemplates.id,
  name: transactionTemplates.name,
  type: transactionTemplates.type,
  transactionName: transactionTemplates.transactionName,
  amount: transactionTemplates.amount,
  accountId: transactionTemplates.accountId,
  toAccountId: transactionTemplates.toAccountId,
  categoryId: transactionTemplates.categoryId,
  location: transactionTemplates.location,
  note: transactionTemplates.note,
  tags: transactionTemplates.tags,
  useCount: transactionTemplates.useCount,
  lastUsedAt: transactionTemplates.lastUsedAt,
};

export type TemplateRow = {
  id: string;
  name: string;
  type: TemplateType;
  transactionName: string;
  amount: number | null;
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  location: string | null;
  note: string | null;
  tags: string[];
  useCount: number;
  lastUsedAt: Date | null;
};

export type TemplateItemRow = {
  templateId: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  totalPrice: number;
  kind: "ITEM" | "TAX" | "SERVICE";
  rate: number | null;
};

type WriteExecutor = Pick<typeof db, "insert" | "delete">;

export const loadTemplateItems = async (
  executor: SelectExecutor,
  templateIds: string[],
) => {
  const grouped = new Map<string, TemplateItemRow[]>();
  if (templateIds.length === 0) return grouped;

  const rows = await executor
    .select({
      templateId: transactionTemplateItems.templateId,
      name: transactionTemplateItems.name,
      quantity: transactionTemplateItems.quantity,
      unit: transactionTemplateItems.unit,
      totalPrice: transactionTemplateItems.totalPrice,
      kind: transactionTemplateItems.kind,
      rate: transactionTemplateItems.rate,
    })
    .from(transactionTemplateItems)
    .where(inArray(transactionTemplateItems.templateId, templateIds))
    .orderBy(asc(transactionTemplateItems.position));

  for (const row of rows) {
    const list = grouped.get(row.templateId) ?? [];
    list.push(row);
    grouped.set(row.templateId, list);
  }
  return grouped;
};

export const withItems = async (executor: SelectExecutor, rows: TemplateRow[]) => {
  const items = await loadTemplateItems(
    executor,
    rows.map((row) => row.id),
  );
  return rows.map((row) => ({ ...row, items: items.get(row.id) ?? [] }));
};

export const replaceTemplateItems = async (
  executor: WriteExecutor,
  templateId: string,
  items: ItemInput[],
) => {
  await executor
    .delete(transactionTemplateItems)
    .where(eq(transactionTemplateItems.templateId, templateId));
  if (items.length === 0) return;

  await executor.insert(transactionTemplateItems).values(
    items.map((item, position) => ({
      templateId,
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

export const missingFields = (state: {
  type: TemplateType;
  amount: number | null;
  accountId: string | null;
  toAccountId: string | null;
}) => {
  const missing: string[] = [];
  if (state.amount === null) missing.push("amount");
  if (!state.accountId) missing.push("account_id");
  if (state.type === "TRANSFER" && !state.toAccountId) {
    missing.push("to_account_id");
  }
  return missing;
};

export const toTemplateResponse = (
  row: TemplateRow & { items: TemplateItemRow[] },
) => ({
  id: row.id,
  name: row.name,
  type: row.type,
  transaction_name: row.transactionName,
  amount: row.amount,
  account_id: row.accountId,
  to_account_id: row.toAccountId,
  category_id: row.categoryId,
  location: row.location,
  note: row.note,
  tags: row.tags,
  items: row.items.map((item) => ({
    name: item.name,
    quantity: item.quantity ?? 1,
    unit: item.unit,
    total_price: item.totalPrice,
    kind: item.kind,
    rate: item.rate,
  })),
  use_count: row.useCount,
  last_used_at: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
  missing: missingFields(row),
});

export const findOwnedTemplate = async (userId: string, templateId: string) => {
  const [row] = await db
    .select(templateColumns)
    .from(transactionTemplates)
    .where(
      and(
        eq(transactionTemplates.id, templateId),
        eq(transactionTemplates.userId, userId),
      ),
    );

  if (!row) throw ApiError.notFound(TEMPLATE_MESSAGE.NOT_FOUND);
  return row;
};

export const assertNameAvailable = async ({
  userId,
  name,
  exceptId,
}: {
  userId: string;
  name: string;
  exceptId?: string;
}) => {
  const [taken] = await db
    .select({ id: transactionTemplates.id })
    .from(transactionTemplates)
    .where(
      and(
        eq(transactionTemplates.userId, userId),
        sql`lower(${transactionTemplates.name}) = ${name.toLowerCase()}`,
        exceptId ? sql`${transactionTemplates.id} <> ${exceptId}` : undefined,
      ),
    )
    .limit(1);

  if (taken) throw ApiError.conflict(TEMPLATE_MESSAGE.NAME_EXISTS);
};

const invalid = (field: string, message: string) =>
  ApiError.badRequest(message, { [field]: [message] });

export const assertItemsAllowed = ({
  type,
  count,
}: {
  type: TemplateType;
  count: number;
}) => {
  if (type === "TRANSFER" && count > 0) {
    throw invalid("items", TEMPLATE_MESSAGE.TRANSFER_NO_ITEMS);
  }
};

export const validateTemplateState = async ({
  userId,
  state,
  checkAccounts,
  checkCategory,
}: {
  userId: string;
  state: {
    type: TemplateType;
    accountId: string | null;
    toAccountId: string | null;
    categoryId: string | null;
  };
  checkAccounts: string[];
  checkCategory: boolean;
}) => {
  if (state.type === "TRANSFER") {
    if (state.categoryId) {
      throw invalid("category_id", TEMPLATE_MESSAGE.TRANSFER_NEEDS_NO_CATEGORY);
    }
    if (
      state.accountId &&
      state.toAccountId &&
      state.accountId === state.toAccountId
    ) {
      throw invalid("to_account_id", TEMPLATE_MESSAGE.SAME_ACCOUNT);
    }
  } else if (state.toAccountId) {
    throw invalid("to_account_id", TEMPLATE_MESSAGE.ONLY_TRANSFER_DESTINATION);
  }

  for (const accountId of new Set(checkAccounts)) {
    const [account] = await db
      .select({ status: accounts.status })
      .from(accounts)
      .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)));
    if (!account) throw ApiError.notFound("Account not found");
    if (account.status === "ARCHIVED") {
      throw ApiError.businessRule(ACCOUNT_MESSAGE.ARCHIVED_NOT_ALLOWED);
    }
  }

  if (checkCategory && state.categoryId) {
    const [category] = await db
      .select({ type: categories.type })
      .from(categories)
      .where(
        and(eq(categories.id, state.categoryId), eq(categories.userId, userId)),
      );
    if (!category) throw ApiError.notFound("Category not found");
    if (category.type !== state.type) {
      throw ApiError.businessRule(TEMPLATE_MESSAGE.CATEGORY_TYPE_MISMATCH);
    }
  }
};
