import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { transactions } from "../../db/schema/transactions.js";
import { LocationsQuery } from "../../validations/transaction.validation.js";

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (m) => `\\${m}`);

export const listLocations = async ({
  userId,
  query,
}: {
  userId: string;
  query: LocationsQuery;
}) => {
  const key = sql`lower(trim(${transactions.location}))`;
  const q = query.q?.toLowerCase();

  const rows = await db
    .select({
      location: sql<string>`(array_agg(trim(${transactions.location}) order by ${transactions.date} desc, ${transactions.id} desc))[1]`,
      count: sql<number>`count(*)`.mapWith(Number),
      lastUsedAt: sql<Date>`max(${transactions.date})`.mapWith(
        (value) => new Date(value),
      ),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        isNull(transactions.deletedAt),
        isNotNull(transactions.location),
        sql`trim(${transactions.location}) <> ''`,
        q ? sql`${key} like ${`%${escapeLike(q)}%`}` : undefined,
      ),
    )
    .groupBy(key)
    .orderBy(
      ...(q ? [sql`(${key} like ${`${escapeLike(q)}%`}) desc`] : []),
      sql`count(*) desc`,
      sql`max(${transactions.date}) desc`,
      key,
    )
    .limit(query.limit);

  return rows.map((row) => ({
    location: row.location,
    count: row.count,
    last_used_at: row.lastUsedAt.toISOString(),
  }));
};
