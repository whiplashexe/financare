import { afterAll, describe, expect, it } from "bun:test";
import express from "express";
import type { AddressInfo } from "node:net";
import { createCors, parseOrigins } from "../../middlewares/cors.middleware.js";

const app = express();
app.use(
  createCors({
    origins: parseOrigins("https://app.example.com/, http://localhost:5173"),
  }),
);
app.get("/ping", (_req, res) => {
  res.setHeader("Retry-After", "5");
  res.json({ ok: true });
});

const server = app.listen(0);
const base = `http://localhost:${(server.address() as AddressInfo).port}`;

afterAll(() => {
  server.close();
});

describe("parseOrigins", () => {
  it("splits, trims, and drops trailing slashes and blanks", () => {
    expect([...parseOrigins(" https://a.com/ , ,http://b.com ")]).toEqual([
      "https://a.com",
      "http://b.com",
    ]);
  });

  it("returns an empty set for no value", () => {
    expect(parseOrigins(undefined).size).toBe(0);
    expect(parseOrigins("").size).toBe(0);
  });
});

describe("CORS allow-list", () => {
  it("reflects an allowed origin with credentials", async () => {
    const res = await fetch(`${base}/ping`, {
      headers: { origin: "https://app.example.com" },
    });

    expect(res.headers.get("access-control-allow-origin")).toBe(
      "https://app.example.com",
    );
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
    expect(res.headers.get("access-control-expose-headers")).toContain(
      "Retry-After",
    );
  });

  it("sends no CORS headers to an origin that is not listed", async () => {
    const res = await fetch(`${base}/ping`, {
      headers: { origin: "https://evil.example.com" },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
    expect(res.headers.get("access-control-allow-credentials")).toBeNull();
  });

  it("serves requests without an Origin header (mobile)", async () => {
    const res = await fetch(`${base}/ping`);
    expect(res.status).toBe(200);
  });

  it("answers the preflight with the headers the clients send", async () => {
    const res = await fetch(`${base}/ping`, {
      method: "OPTIONS",
      headers: {
        origin: "http://localhost:5173",
        "access-control-request-method": "PATCH",
        "access-control-request-headers":
          "authorization,content-type,idempotency-key,x-client,x-requested-with",
      },
    });
    const allowed = res.headers
      .get("access-control-allow-headers")!
      .toLowerCase();

    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );
    expect(res.headers.get("access-control-allow-methods")).toContain("PATCH");
    for (const name of [
      "authorization",
      "idempotency-key",
      "x-client",
      "x-requested-with",
    ]) {
      expect(allowed).toContain(name);
    }
  });

  it("does not approve the preflight of an unlisted origin", async () => {
    const res = await fetch(`${base}/ping`, {
      method: "OPTIONS",
      headers: {
        origin: "https://evil.example.com",
        "access-control-request-method": "POST",
      },
    });
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});
