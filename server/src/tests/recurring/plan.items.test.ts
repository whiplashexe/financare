import { afterAll, afterEach, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  oneTimePlanItems,
  recurringPlanItems,
} from "../../db/schema/plan.items.js";
import {
  createUser,
  dayInJakarta,
  deleteUsers,
  startServer,
} from "../helpers.js";

const SECRET = "test-cron-secret-0123456789";
const server = startServer();
const emails: string[] = [];
const previousSecret = process.env.CRON_SECRET;

beforeAll(() => {
  process.env.CRON_SECRET = SECRET;
});

afterEach(() => {
  process.env.CRON_SECRET = SECRET;
});

const newUser = async () => {
  const user = await createUser(server);
  emails.push(user.email);
  return user;
};

type User = Awaited<ReturnType<typeof newUser>>;

const call = (method: string, path: string, user: User, body?: unknown) =>
  server.request({
    method,
    path,
    body,
    headers: { authorization: `Bearer ${user.accessToken}` },
  });

const createAccount = async (user: User) => {
  const res = await call("POST", "/accounts", user, {
    name: `Account ${crypto.randomUUID().slice(0, 8)}`,
    type: "BANK",
    initial_balance: 5_000_000,
  });
  return (await res.json()).data as Record<string, any>;
};

const LINES = [
  { name: "Rice", quantity: 2, unit: "kg", total_price: 30_000, kind: "ITEM" },
  { name: "Service", quantity: 1, total_price: 3_000, kind: "SERVICE", rate: 10 },
];

const EXPECTED = [
  { name: "Rice", quantity: 2, unit: "kg", total_price: 30_000, kind: "ITEM", rate: null },
  { name: "Service", quantity: 1, unit: null, total_price: 3_000, kind: "SERVICE", rate: 10 },
];

const recurringBody = (accountId: string, extra: Record<string, unknown> = {}) => ({
  name: "Groceries",
  type: "OUTCOME",
  amount: 33_000,
  account_id: accountId,
  frequency: "WEEKLY",
  start_date: dayInJakarta(0),
  reminder_offsets: [0],
  ...extra,
});

const makeRecurring = async (user: User, accountId: string, extra: Record<string, unknown> = {}) => {
  const res = await call("POST", "/recurring-plans", user, recurringBody(accountId, extra));
  return { status: res.status, data: (await res.json()).data as Record<string, any> };
};

const makeOneTime = async (user: User, extra: Record<string, unknown> = {}) => {
  const res = await call("POST", "/one-time-plans", user, {
    name: "Party",
    date: dayInJakarta(5),
    target_amount: 33_000,
    reminder_offsets: [1],
    ...extra,
  });
  return { status: res.status, data: (await res.json()).data as Record<string, any> };
};

const transactionOf = async (user: User, id: string) =>
  (await (await call("GET", `/transactions/${id}`, user)).json()).data as Record<string, any>;

afterAll(async () => {
  if (previousSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = previousSecret;
  try {
    await deleteUsers(emails);
  } finally {
    server.close();
  }
});

describe("recurring plan items", () => {
  it("a plan without items has an empty list", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    const { status, data } = await makeRecurring(user, account.id);

    expect(status).toBe(201);
    expect(data.items).toEqual([]);
  });

  it("stores items on create and returns them from the list and the detail", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    const { data } = await makeRecurring(user, account.id, { items: LINES });
    const list = (await (await call("GET", "/recurring-plans", user)).json()).data;
    const detail = (await (await call("GET", `/recurring-plans/${data.id}`, user)).json()).data;

    expect(data.items).toEqual(EXPECTED);
    expect(list[0].items).toEqual(EXPECTED);
    expect(detail.items).toEqual(EXPECTED);
  });

  it("PATCH replaces items, keeps them when omitted, and clears them with []", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const { data } = await makeRecurring(user, account.id, { items: LINES });

    const renamed = await call("PATCH", `/recurring-plans/${data.id}`, user, { name: "Market" });
    expect((await renamed.json()).data.items).toEqual(EXPECTED);

    const replaced = await call("PATCH", `/recurring-plans/${data.id}`, user, {
      items: [{ name: "Egg", quantity: 12, unit: "pcs", total_price: 30_000 }],
    });
    expect((await replaced.json()).data.items).toEqual([
      { name: "Egg", quantity: 12, unit: "pcs", total_price: 30_000, kind: "ITEM", rate: null },
    ]);

    const cleared = await call("PATCH", `/recurring-plans/${data.id}`, user, { items: [] });
    expect((await cleared.json()).data.items).toEqual([]);
  });

  it("400: invalid items are rejected and nothing is created", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    const tooMany = Array.from({ length: 101 }, (_, i) => ({ name: `Item ${i}`, total_price: 1 }));
    for (const items of [tooMany, [{ name: "", total_price: 1 }], [{ name: "Tax", total_price: 1, kind: "TAX" }]]) {
      const res = await call("POST", "/recurring-plans", user, recurringBody(account.id, { items }));
      expect(res.status).toBe(400);
    }
    const list = (await (await call("GET", "/recurring-plans", user)).json()).data;
    expect(list).toEqual([]);
  });

  it("confirming a period copies the items into the transaction and keeps the plan amount", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(0);
    const { data } = await makeRecurring(user, account.id, { items: LINES, start_date: start });

    const res = await call("POST", `/recurring-plans/${data.id}/occurrences/${start}/confirm`, user, {});
    const json = await res.json();
    const transaction = await transactionOf(user, json.data.transaction.id);

    expect(res.status).toBe(201);
    expect(transaction.amount).toBe(33_000);
    expect(transaction.items).toEqual(
      EXPECTED.map((item) => expect.objectContaining({ name: item.name, kind: item.kind })),
    );
    expect(transaction.items_total).toBe(33_000);
  });

  it("confirming with items replaces the default items for that transaction only", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(0);
    const { data } = await makeRecurring(user, account.id, { items: LINES, start_date: start });

    const res = await call("POST", `/recurring-plans/${data.id}/occurrences/${start}/confirm`, user, {
      amount: 90_000,
      items: [{ name: "Oil change", total_price: 90_000 }],
    });
    const json = await res.json();
    const transaction = await transactionOf(user, json.data.transaction.id);
    const plan = (await (await call("GET", `/recurring-plans/${data.id}`, user)).json()).data;

    expect(res.status).toBe(201);
    expect(transaction.amount).toBe(90_000);
    expect(transaction.items.map((item: any) => item.name)).toEqual(["Oil change"]);
    expect(plan.items).toEqual(EXPECTED);
  });

  it("400: confirm rejects invalid items", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(0);
    const { data } = await makeRecurring(user, account.id, { start_date: start });

    const res = await call("POST", `/recurring-plans/${data.id}/occurrences/${start}/confirm`, user, {
      items: [{ name: "", total_price: 1 }],
    });

    expect(res.status).toBe(400);
  });

  it("a later change to the plan items does not touch past transactions", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(0);
    const { data } = await makeRecurring(user, account.id, { items: LINES, start_date: start });
    const confirmed = await (
      await call("POST", `/recurring-plans/${data.id}/occurrences/${start}/confirm`, user, {})
    ).json();

    await call("PATCH", `/recurring-plans/${data.id}`, user, { items: [] });

    const transaction = await transactionOf(user, confirmed.data.transaction.id);
    expect(transaction.items.length).toBe(2);
  });

  it("auto-record copies the items into the recorded transaction", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const { data } = await makeRecurring(user, account.id, {
      items: LINES,
      auto_record: true,
      start_date: dayInJakarta(0),
    });

    const run = await server.request({
      method: "GET",
      path: "/internal/cron/recurring-auto-record",
      headers: { authorization: `Bearer ${SECRET}` },
    });
    expect(run.status).toBe(200);

    const detail = (await (await call("GET", `/recurring-plans/${data.id}`, user)).json()).data;
    expect(detail.transactions.length).toBe(1);
    const transaction = await transactionOf(user, detail.transactions[0].id);
    expect(transaction.source).toBe("AUTO");
    expect(transaction.items.map((item: any) => item.name)).toEqual(["Rice", "Service"]);
  });

  it("deleting the plan removes its items", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const { data } = await makeRecurring(user, account.id, { items: LINES });

    const res = await call("DELETE", `/recurring-plans/${data.id}`, user);

    expect(res.status).toBe(204);
    const rows = await db.select().from(recurringPlanItems).where(eq(recurringPlanItems.planId, data.id));
    expect(rows).toEqual([]);
  });
});

describe("one-time plan items", () => {
  it("stores items on create and returns them from the list and the detail", async () => {
    const user = await newUser();

    const { status, data } = await makeOneTime(user, { items: LINES });
    const list = (await (await call("GET", "/one-time-plans", user)).json()).data;
    const detail = (await (await call("GET", `/one-time-plans/${data.id}`, user)).json()).data;

    expect(status).toBe(201);
    expect(data.items).toEqual(EXPECTED);
    expect(list[0].items).toEqual(EXPECTED);
    expect(detail.items).toEqual(EXPECTED);
  });

  it("a plan without items has an empty list", async () => {
    const user = await newUser();
    const { data } = await makeOneTime(user);
    expect(data.items).toEqual([]);
  });

  it("PATCH replaces items, keeps them when omitted, and clears them with []", async () => {
    const user = await newUser();
    const { data } = await makeOneTime(user, { items: LINES });

    const renamed = await call("PATCH", `/one-time-plans/${data.id}`, user, { name: "Big party" });
    expect((await renamed.json()).data.items).toEqual(EXPECTED);

    const replaced = await call("PATCH", `/one-time-plans/${data.id}`, user, {
      items: [{ name: "Cake", total_price: 150_000 }],
    });
    expect((await replaced.json()).data.items).toEqual([
      { name: "Cake", quantity: 1, unit: null, total_price: 150_000, kind: "ITEM", rate: null },
    ]);

    const cleared = await call("PATCH", `/one-time-plans/${data.id}`, user, { items: [] });
    expect((await cleared.json()).data.items).toEqual([]);
  });

  it("400: invalid items are rejected", async () => {
    const user = await newUser();
    const res = await call("POST", "/one-time-plans", user, {
      name: "Party",
      date: dayInJakarta(5),
      target_amount: 1000,
      reminder_offsets: [1],
      items: [{ name: "Bad", total_price: -1 }],
    });
    expect(res.status).toBe(400);
  });

  it("completing with a transaction copies the items", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const { data } = await makeOneTime(user, { items: LINES, source_account_id: account.id });

    const res = await call("POST", `/one-time-plans/${data.id}/complete`, user, {
      create_transaction: true,
    });
    const json = await res.json();
    const transaction = await transactionOf(user, json.data.transaction.id);

    expect(res.status).toBe(200);
    expect(transaction.items.map((item: any) => item.name)).toEqual(["Rice", "Service"]);
    expect(transaction.amount).toBe(33_000);
  });

  it("completing with items replaces the default items for that transaction only", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const { data } = await makeOneTime(user, { items: LINES, source_account_id: account.id });

    const res = await call("POST", `/one-time-plans/${data.id}/complete`, user, {
      create_transaction: true,
      amount: 50_000,
      items: [{ name: "Cake", total_price: 50_000 }],
    });
    const json = await res.json();
    const transaction = await transactionOf(user, json.data.transaction.id);

    expect(res.status).toBe(200);
    expect(transaction.amount).toBe(50_000);
    expect(transaction.items.map((item: any) => item.name)).toEqual(["Cake"]);
  });

  it("400: items without create_transaction are rejected", async () => {
    const user = await newUser();
    const { data } = await makeOneTime(user);

    const res = await call("POST", `/one-time-plans/${data.id}/complete`, user, {
      items: [{ name: "Cake", total_price: 1 }],
    });

    expect(res.status).toBe(400);
  });

  it("deleting the plan removes its items", async () => {
    const user = await newUser();
    const { data } = await makeOneTime(user, { items: LINES });

    const res = await call("DELETE", `/one-time-plans/${data.id}`, user);

    expect(res.status).toBe(204);
    const rows = await db.select().from(oneTimePlanItems).where(eq(oneTimePlanItems.planId, data.id));
    expect(rows).toEqual([]);
  });
});
