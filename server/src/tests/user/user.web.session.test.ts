import { afterAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { refreshTokens } from "../../db/schema/refresh.tokens.js";
import { hashToken } from "../../utils/token.util.js";
import {
  createUser,
  deleteUser,
  startServer,
  uniqueEmail,
} from "../helpers.js";

const server = startServer();
const emails: string[] = [];

const web = { "x-client": "web" };
const webCsrf = { ...web, "x-requested-with": "fetch" };

const cookieOf = (res: Response) =>
  res.headers.getSetCookie().find((line) => line.startsWith("refresh_token="));

const tokenOf = (line: string) =>
  decodeURIComponent(line.split(";")[0]!.slice("refresh_token=".length));

const webLogin = async () => {
  const user = await createUser(server);
  emails.push(user.email);
  const res = await server.post({
    path: "/auth/login",
    body: { email: user.email, password: user.password },
    headers: web,
  });
  return { user, res, cookie: cookieOf(res)! };
};

const sendCookie = (cookie: string) => `refresh_token=${tokenOf(cookie)}`;

afterAll(async () => {
  try {
    for (const email of emails) await deleteUser(email);
  } finally {
    server.close();
  }
});

describe("web client: login and register", () => {
  it("login sets an HttpOnly refresh cookie and keeps the token out of the body", async () => {
    const { res, cookie } = await webLogin();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.access_token).toBeString();
    expect(json.data.refresh_token).toBeUndefined();
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Path=/api/v1/auth");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Max-Age=2592000");
    expect(cookie).not.toContain("Secure");
  });

  it("register sets the cookie too", async () => {
    const email = uniqueEmail();
    emails.push(email);
    const res = await server.post({
      path: "/auth/register",
      body: { name: "Web", email, password: "secret123" },
      headers: web,
    });
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.refresh_token).toBeUndefined();
    expect(cookieOf(res)).toBeString();
  });

  it("the cookie holds a valid session token", async () => {
    const { user, cookie } = await webLogin();
    const rows = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, hashToken(tokenOf(cookie))));

    expect(rows).toHaveLength(1);
    expect(rows[0]!.userId).toBe(user.userId);
  });

  it("mobile login is unchanged: token in the body, no cookie", async () => {
    const user = await createUser(server);
    emails.push(user.email);
    const res = await server.post({
      path: "/auth/login",
      body: { email: user.email, password: user.password },
    });
    const json = await res.json();

    expect(json.data.refresh_token).toBeString();
    expect(cookieOf(res)).toBeUndefined();
  });
});

describe("web client: refresh", () => {
  it("rotates the cookie and returns only an access token", async () => {
    const { cookie } = await webLogin();

    const res = await server.post({
      path: "/auth/refresh",
      headers: { ...webCsrf, cookie: sendCookie(cookie) },
      body: {},
    });
    const json = await res.json();
    const next = cookieOf(res);

    expect(res.status).toBe(200);
    expect(json.data.access_token).toBeString();
    expect(json.data.refresh_token).toBeUndefined();
    expect(next).toBeString();
    expect(tokenOf(next!)).not.toBe(tokenOf(cookie));
  });

  it("403: the cookie without X-Requested-With is refused and not consumed", async () => {
    const { cookie } = await webLogin();

    const res = await server.post({
      path: "/auth/refresh",
      headers: { ...web, cookie: sendCookie(cookie) },
      body: {},
    });
    const json = await res.json();

    expect(res.status).toBe(403);
    expect(json.code).toBe("CSRF_REQUIRED");

    const retry = await server.post({
      path: "/auth/refresh",
      headers: { ...webCsrf, cookie: sendCookie(cookie) },
      body: {},
    });
    expect(retry.status).toBe(200);
  });

  it("401: no cookie means no session", async () => {
    const res = await server.post({
      path: "/auth/refresh",
      headers: webCsrf,
      body: {},
    });
    expect(res.status).toBe(401);
  });

  it("401 and clears the cookie when the token is unknown", async () => {
    const res = await server.post({
      path: "/auth/refresh",
      headers: { ...webCsrf, cookie: "refresh_token=not-a-real-token" },
      body: {},
    });

    expect(res.status).toBe(401);
    expect(cookieOf(res)).toContain("Expires=Thu, 01 Jan 1970");
  });

  it("reusing a rotated cookie revokes the family", async () => {
    const { cookie } = await webLogin();
    const headers = { ...webCsrf, cookie: sendCookie(cookie) };

    const first = await server.post({
      path: "/auth/refresh",
      headers,
      body: {},
    });
    const reuse = await server.post({
      path: "/auth/refresh",
      headers,
      body: {},
    });
    const chained = await server.post({
      path: "/auth/refresh",
      headers: { ...webCsrf, cookie: sendCookie(cookieOf(first)!) },
      body: {},
    });

    expect(reuse.status).toBe(401);
    expect(chained.status).toBe(401);
  });

  it("a body token still works for a web client without a cookie", async () => {
    const user = await createUser(server);
    emails.push(user.email);

    const res = await server.post({
      path: "/auth/refresh",
      headers: web,
      body: { refresh_token: user.refreshToken },
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(cookieOf(res)).toBeString();
    expect(json.data.refresh_token).toBeUndefined();
  });

  it("mobile refresh without a token is still 400", async () => {
    const res = await server.post({ path: "/auth/refresh", body: {} });
    expect(res.status).toBe(400);
  });
});

describe("web client: logout", () => {
  it("revokes the session and clears the cookie", async () => {
    const { cookie } = await webLogin();

    const res = await server.post({
      path: "/auth/logout",
      headers: { ...webCsrf, cookie: sendCookie(cookie) },
      body: {},
    });

    expect(res.status).toBe(204);
    expect(cookieOf(res)).toContain("Expires=Thu, 01 Jan 1970");

    const after = await server.post({
      path: "/auth/refresh",
      headers: { ...webCsrf, cookie: sendCookie(cookie) },
      body: {},
    });
    expect(after.status).toBe(401);
  });

  it("403: the cookie without X-Requested-With cannot log the user out", async () => {
    const { cookie } = await webLogin();

    const res = await server.post({
      path: "/auth/logout",
      headers: { ...web, cookie: sendCookie(cookie) },
      body: {},
    });
    expect(res.status).toBe(403);

    const still = await server.post({
      path: "/auth/refresh",
      headers: { ...webCsrf, cookie: sendCookie(cookie) },
      body: {},
    });
    expect(still.status).toBe(200);
  });

  it("204 even when there is no cookie", async () => {
    const res = await server.post({
      path: "/auth/logout",
      headers: webCsrf,
      body: {},
    });
    expect(res.status).toBe(204);
  });
});
