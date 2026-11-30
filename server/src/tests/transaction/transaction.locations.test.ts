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

const call = (method: string, path: string, user: User | undefined, body?: unknown) =>
  server.request({
    method,
    path,
    body,
    headers: user ? { authorization: `Bearer ${user.accessToken}` } : {},
  });

const createAccount = async (user: User) => {
  const res = await call("POST", "/accounts", user, {
    name: `Account ${crypto.randomUUID().slice(0, 8)}`,
    type: "CASH",
    initial_balance: 1_000_000,
  });
  return (await res.json()).data.id as string;
};

const record = async (
  user: User,
  accountId: string,
  location: string | undefined,
  date: string,
) => {
  const res = await call("POST", "/transactions", user, {
    type: "OUTCOME",
    name: "Coffee",
    amount: 25_000,
    account_id: accountId,
    date,
    ...(location === undefined ? {} : { location }),
  });
  return (await res.json()).data.transaction.id as string;
};

const locations = async (user: User, query = "") => {
  const res = await call("GET", `/transactions/locations${query}`, user);
  return { status: res.status, json: await res.json() };
};

afterAll(async () => {
  try {
    await deleteUsers(emails);
  } finally {
    server.close();
  }
});

describe("GET /transactions/locations", () => {
  it("groups locations ignoring case and spaces, most used first, with the latest spelling", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    await record(user, account, "tomoro coffee sanur", "2026-11-01T09:00:00Z");
    await record(user, account, "  Tomoro Coffee Sanur ", "2026-11-03T09:00:00Z");
    await record(user, account, "TOMORO COFFEE SANUR", "2026-11-02T09:00:00Z");
    await record(user, account, "Indomaret Renon", "2026-11-04T09:00:00Z");
    await record(user, account, undefined, "2026-11-05T09:00:00Z");
    await record(user, account, "   ", "2026-11-05T10:00:00Z");

    const { status, json } = await locations(user);

    expect(status).toBe(200);
    expect(json.data).toEqual([
      {
        location: "Tomoro Coffee Sanur",
        count: 3,
        last_used_at: "2026-11-03T09:00:00.000Z",
      },
      {
        location: "Indomaret Renon",
        count: 1,
        last_used_at: "2026-11-04T09:00:00.000Z",
      },
    ]);
  });

  it("filters by q case-insensitively and ranks prefix matches first", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    await record(user, account, "Kopi Tomoro Renon", "2026-11-01T09:00:00Z");
    await record(user, account, "Kopi Tomoro Renon", "2026-11-02T09:00:00Z");
    await record(user, account, "Tomoro Coffee Sanur", "2026-11-03T09:00:00Z");
    await record(user, account, "Indomaret Renon", "2026-11-04T09:00:00Z");

    const { json } = await locations(user, "?q=TOMO");

    expect(json.data.map((row: any) => row.location)).toEqual([
      "Tomoro Coffee Sanur",
      "Kopi Tomoro Renon",
    ]);
  });

  it("matches % and _ literally", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    await record(user, account, "Toko 100% Halal", "2026-11-01T09:00:00Z");
    await record(user, account, "Toko Seratus", "2026-11-02T09:00:00Z");

    const percent = await locations(user, "?q=100%25");
    const underscore = await locations(user, "?q=Tok_");

    expect(percent.json.data.map((row: any) => row.location)).toEqual(["Toko 100% Halal"]);
    expect(underscore.json.data).toEqual([]);
  });

  it("leaves out trashed transactions and other users' locations", async () => {
    const user = await newUser();
    const other = await newUser();
    const account = await createAccount(user);
    const otherAccount = await createAccount(other);
    const trashed = await record(user, account, "Old Place", "2026-11-01T09:00:00Z");
    await record(user, account, "Current Place", "2026-11-02T09:00:00Z");
    await record(other, otherAccount, "Someone Else Place", "2026-11-02T09:00:00Z");
    await call("DELETE", `/transactions/${trashed}`, user);

    const { json } = await locations(user);

    expect(json.data.map((row: any) => row.location)).toEqual(["Current Place"]);
  });

  it("applies limit and rejects bad queries", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    for (const [index, place] of ["A Place", "B Place", "C Place"].entries()) {
      await record(user, account, place, `2026-11-0${index + 1}T09:00:00Z`);
    }

    expect((await locations(user, "?limit=2")).json.data).toHaveLength(2);
    expect((await locations(user, "?limit=0")).status).toBe(400);
    expect((await locations(user, "?limit=21")).status).toBe(400);
    expect((await locations(user, "?unknown=1")).status).toBe(400);
    expect((await call("GET", "/transactions/locations", undefined)).status).toBe(401);
  });
});
