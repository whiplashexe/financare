import { afterAll, describe, expect, it } from "bun:test";
import { createUser, deleteUsers, startServer } from "../helpers.js";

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
    initial_balance: 100_000,
  });
  return (await res.json()).data as Record<string, any>;
};

afterAll(async () => {
  try {
    await deleteUsers(emails);
  } finally {
    server.close();
  }
});

describe("editing a transaction with the full body the app sends", () => {
  it("keeps an unchanged outcome intact and applies the changed fields", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const created = (
      await (
        await call("POST", "/transactions", user, {
          type: "OUTCOME",
          name: "Coffee",
          amount: 45_000,
          date: new Date(Date.now() - 3_600_000).toISOString(),
          account_id: account.id,
          tags: ["work"],
          items: [{ name: "Latte", quantity: 2, unit: "cup", total_price: 45_000 }],
        })
      ).json()
    ).data.transaction;

    const res = await call("PATCH", `/transactions/${created.id}`, user, {
      type: "OUTCOME",
      name: "Coffee with friends",
      amount: 50_000,
      date: created.date,
      account_id: account.id,
      to_account_id: null,
      category_id: null,
      location: null,
      note: null,
      tags: ["work"],
      items: [{ name: "Latte", quantity: 2, unit: "cup", total_price: 45_000 }],
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.transaction.name).toBe("Coffee with friends");
    expect(json.data.transaction.amount).toBe(50_000);
    expect(json.data.transaction.date).toBe(created.date);
    expect(json.data.transaction.items).toHaveLength(1);
    expect(json.data.balances_after[account.id]).toBe(50_000);
  });

  it("turns an outcome into a transfer and back", async () => {
    const user = await newUser();
    const a = await createAccount(user);
    const b = await createAccount(user);
    const created = (
      await (
        await call("POST", "/transactions", user, {
          type: "OUTCOME",
          name: "Move money",
          amount: 20_000,
          account_id: a.id,
          items: [{ name: "Thing", total_price: 20_000 }],
        })
      ).json()
    ).data.transaction;

    const toTransfer = await call("PATCH", `/transactions/${created.id}`, user, {
      type: "TRANSFER",
      name: "Move money",
      amount: 20_000,
      date: created.date,
      account_id: a.id,
      to_account_id: b.id,
      admin_fee: 2_500,
      category_id: null,
      location: null,
      note: null,
      tags: [],
      items: [],
    });
    expect(toTransfer.status).toBe(200);
    expect((await toTransfer.json()).data.transaction.admin_fee).toBe(2_500);

    const back = await call("PATCH", `/transactions/${created.id}`, user, {
      type: "OUTCOME",
      name: "Move money",
      amount: 20_000,
      date: created.date,
      account_id: a.id,
      to_account_id: null,
      category_id: null,
      location: null,
      note: null,
      tags: [],
      items: [],
    });
    const json = await back.json();

    expect(back.status).toBe(200);
    expect(json.data.transaction.to_account_id).toBeNull();
    expect(json.data.transaction.admin_fee).toBeNull();
  });

  it("removes the admin fee when a transfer is saved with 0", async () => {
    const user = await newUser();
    const a = await createAccount(user);
    const b = await createAccount(user);
    const created = (
      await (
        await call("POST", "/transactions", user, {
          type: "TRANSFER",
          name: "Top up",
          amount: 10_000,
          account_id: a.id,
          to_account_id: b.id,
          admin_fee: 1_000,
        })
      ).json()
    ).data.transaction;

    const res = await call("PATCH", `/transactions/${created.id}`, user, {
      type: "TRANSFER",
      name: "Top up",
      amount: 10_000,
      date: created.date,
      account_id: a.id,
      to_account_id: b.id,
      admin_fee: 0,
      category_id: null,
      location: null,
      note: null,
      tags: [],
      items: [],
    });

    expect(res.status).toBe(200);
    expect((await res.json()).data.transaction.admin_fee).toBe(0);
  });
});
