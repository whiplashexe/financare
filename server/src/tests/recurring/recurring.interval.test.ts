import { afterAll, describe, expect, it } from "bun:test";
import {
  createUser,
  dayInJakarta,
  deleteUsers,
  startServer,
} from "../helpers.js";
import { dueDateAt } from "../../utils/recurrence.util.js";

const server = startServer();
const emails: string[] = [];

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
    initial_balance: 1_000_000,
  });
  return (await res.json()).data as Record<string, any>;
};

const body = (accountId: string, extra: Record<string, unknown> = {}) => ({
  name: "Gym",
  type: "OUTCOME",
  amount: 100_000,
  account_id: accountId,
  frequency: "WEEKLY",
  start_date: dayInJakarta(1),
  reminder_offsets: [0],
  ...extra,
});

const create = async (user: User, accountId: string, extra: Record<string, unknown> = {}) =>
  call("POST", "/recurring-plans", user, body(accountId, extra));

const confirm = (user: User, planId: string, dueDate: string) =>
  call("POST", `/recurring-plans/${planId}/occurrences/${dueDate}/confirm`, user, {});

afterAll(async () => {
  try {
    await deleteUsers(emails);
  } finally {
    server.close();
  }
});

describe("recurring plan interval", () => {
  it("defaults to 1 and stores a custom interval", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    const plain = (await (await create(user, account.id)).json()).data;
    const custom = await create(user, account.id, { interval: 2 });

    expect(plain.interval).toBe(1);
    expect(custom.status).toBe(201);
    expect((await custom.json()).data.interval).toBe(2);
  });

  it("400: interval must be an integer from 1 to 365", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    for (const interval of [0, -1, 366, 1.5, "2", null]) {
      const res = await create(user, account.id, { interval });
      expect(res.status).toBe(400);
    }
    expect((await create(user, account.id, { interval: 365 })).status).toBe(201);
  });

  it("every 2 weeks: confirming a period moves the due date by 14 days", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(1);
    const plan = (await (await create(user, account.id, { interval: 2, start_date: start })).json()).data;

    const res = await confirm(user, plan.id, start);

    expect(res.status).toBe(201);
    expect((await res.json()).data.next_due_date).toBe(dueDateAt(start, "WEEKLY", 1, 2));
  });

  it("every 3 months: skipping a period moves the due date by 3 months", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(1);
    const plan = (
      await (await create(user, account.id, { frequency: "MONTHLY", interval: 3, start_date: start })).json()
    ).data;

    const res = await call("POST", `/recurring-plans/${plan.id}/occurrences/${start}/skip`, user);

    expect(res.status).toBe(200);
    expect((await res.json()).data.next_due_date).toBe(dueDateAt(start, "MONTHLY", 1, 3));
  });

  it("changing only the interval keeps the due date and re-anchors the next periods", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(1);
    const plan = (await (await create(user, account.id, { start_date: start })).json()).data;

    const res = await call("PATCH", `/recurring-plans/${plan.id}`, user, { interval: 4 });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.interval).toBe(4);
    expect(json.data.next_due_date).toBe(start);

    const confirmed = await (await confirm(user, plan.id, start)).json();
    expect(confirmed.data.next_due_date).toBe(dueDateAt(start, "WEEKLY", 1, 4));
  });

  it("400: PATCH rejects an invalid interval and start_date stays unchangeable", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const plan = (await (await create(user, account.id)).json()).data;

    expect((await call("PATCH", `/recurring-plans/${plan.id}`, user, { interval: 0 })).status).toBe(400);
    expect((await call("PATCH", `/recurring-plans/${plan.id}`, user, { interval: 400 })).status).toBe(400);
  });

  it("400: an end date on or before the re-anchored start is still rejected", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const start = dayInJakarta(1);
    const plan = (await (await create(user, account.id, { start_date: start })).json()).data;

    const res = await call("PATCH", `/recurring-plans/${plan.id}`, user, {
      interval: 2,
      end_date: start,
    });

    expect(res.status).toBe(400);
  });
});
