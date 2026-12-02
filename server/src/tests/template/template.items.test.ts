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

const makeTemplate = async (user: User, body: Record<string, unknown>) => {
  const res = await call("POST", "/templates", user, {
    name: `Template ${crypto.randomUUID().slice(0, 8)}`,
    type: "OUTCOME",
    transaction_name: "Coffee",
    ...body,
  });
  return (await res.json()).data as Record<string, any>;
};

const lines = [
  { name: "Coffee", quantity: 2, unit: "cup", total_price: 45_000 },
  { name: "Service charge", total_price: 2_250, kind: "SERVICE", rate: 5 },
  { name: "PB1", total_price: 4_725, kind: "TAX", rate: 10 },
];

const expectedLines = [
  { name: "Coffee", quantity: 2, unit: "cup", total_price: 45_000, kind: "ITEM", rate: null },
  {
    name: "Service charge",
    quantity: 1,
    unit: null,
    total_price: 2_250,
    kind: "SERVICE",
    rate: 5,
  },
  { name: "PB1", quantity: 1, unit: null, total_price: 4_725, kind: "TAX", rate: 10 },
];

afterAll(async () => {
  try {
    await deleteUsers(emails);
  } finally {
    server.close();
  }
});

describe("template items", () => {
  it("stores items in order and returns them on get and list", async () => {
    const user = await newUser();
    const res = await call("POST", "/templates", user, {
      name: "Coffee run",
      type: "OUTCOME",
      transaction_name: "Coffee",
      amount: 51_975,
      items: lines,
    });
    const created = (await res.json()).data;

    expect(res.status).toBe(201);
    expect(created.items).toEqual(expectedLines);

    const detail = (await (await call("GET", `/templates/${created.id}`, user)).json()).data;
    expect(detail.items).toEqual(expectedLines);

    const list = (await (await call("GET", "/templates", user)).json()).data;
    expect(list[0].items).toEqual(expectedLines);
  });

  it("returns an empty list when the template has no items", async () => {
    const user = await newUser();
    const created = await makeTemplate(user, {});

    expect(created.items).toEqual([]);
  });

  it("rejects items on a transfer template", async () => {
    const user = await newUser();
    const res = await call("POST", "/templates", user, {
      name: "Top up",
      type: "TRANSFER",
      transaction_name: "Top up",
      items: [{ name: "Fee", total_price: 1_000 }],
    });

    expect(res.status).toBe(400);
    expect((await res.json()).errors.items).toBeDefined();
  });

  it("rejects an invalid tax line", async () => {
    const user = await newUser();
    const res = await call("POST", "/templates", user, {
      name: "Bad tax",
      type: "OUTCOME",
      transaction_name: "Coffee",
      items: [{ name: "Tax", total_price: 1_000, kind: "TAX" }],
    });

    expect(res.status).toBe(400);
  });

  it("rejects switching to transfer while items remain", async () => {
    const user = await newUser();
    const created = await makeTemplate(user, {
      items: [{ name: "Rice", total_price: 10_000 }],
    });

    const res = await call("PATCH", `/templates/${created.id}`, user, {
      type: "TRANSFER",
      category_id: null,
    });
    expect(res.status).toBe(400);

    const ok = await call("PATCH", `/templates/${created.id}`, user, {
      type: "TRANSFER",
      category_id: null,
      items: [],
    });
    expect(ok.status).toBe(200);
    expect((await ok.json()).data.items).toEqual([]);
  });

  it("replaces the whole list on patch", async () => {
    const user = await newUser();
    const created = await makeTemplate(user, { items: lines });

    const res = await call("PATCH", `/templates/${created.id}`, user, {
      items: [{ name: "Eggs", quantity: 1.5, unit: "kg", total_price: 40_000 }],
    });

    expect(res.status).toBe(200);
    expect((await res.json()).data.items).toEqual([
      { name: "Eggs", quantity: 1.5, unit: "kg", total_price: 40_000, kind: "ITEM", rate: null },
    ]);
  });

  it("keeps the items when a patch does not send them", async () => {
    const user = await newUser();
    const created = await makeTemplate(user, { items: lines });

    const res = await call("PATCH", `/templates/${created.id}`, user, { amount: 60_000 });

    expect(res.status).toBe(200);
    expect((await res.json()).data.items).toEqual(expectedLines);
  });

  it("removes the items when the template is deleted", async () => {
    const user = await newUser();
    const created = await makeTemplate(user, { items: lines });

    const res = await call("DELETE", `/templates/${created.id}`, user);
    expect(res.status).toBe(204);

    const detail = await call("GET", `/templates/${created.id}`, user);
    expect(detail.status).toBe(404);
  });

  it("copies items into the recorded transaction", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const created = await makeTemplate(user, {
      amount: 51_975,
      account_id: account.id,
      items: lines,
    });

    const res = await call("POST", `/templates/${created.id}/record`, user, {});
    expect(res.status).toBe(201);
    const transactionId = (await res.json()).data.transaction.id;

    const detail = (await (await call("GET", `/transactions/${transactionId}`, user)).json()).data;
    expect(detail.items).toEqual(expectedLines);
    expect(detail.amount).toBe(51_975);
  });

  it("copies items from a source transaction", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const transaction = (
      await (
        await call("POST", "/transactions", user, {
          type: "OUTCOME",
          name: "Coffee",
          amount: 51_975,
          account_id: account.id,
          items: lines,
        })
      ).json()
    ).data.transaction;

    const res = await call("POST", "/templates", user, {
      name: "From coffee",
      source_transaction_id: transaction.id,
    });

    expect(res.status).toBe(201);
    expect((await res.json()).data.items).toEqual(expectedLines);
  });

  it("lets explicit items override the copied ones", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const transaction = (
      await (
        await call("POST", "/transactions", user, {
          type: "OUTCOME",
          name: "Coffee",
          amount: 51_975,
          account_id: account.id,
          items: lines,
        })
      ).json()
    ).data.transaction;

    const res = await call("POST", "/templates", user, {
      name: "No items",
      source_transaction_id: transaction.id,
      items: [],
    });

    expect(res.status).toBe(201);
    expect((await res.json()).data.items).toEqual([]);
  });
});
