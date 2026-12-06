import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { AUTH_MESSAGE } from "../constants/response.message.js";
import { ApiError } from "./api.error.util.js";
import { REFRESH_TTL_MS } from "./token.util.js";

type AnyRequest = Request<unknown, unknown, unknown>;

export const REFRESH_COOKIE = "refresh_token";
export const REFRESH_COOKIE_PATH = "/api/v1/auth";

export const isWebClient = (req: AnyRequest) =>
  req.get("x-client")?.toLowerCase() === "web";

const cookieOptions = (): CookieOptions => {
  const sameSite = env?.COOKIE_SAME_SITE ?? "strict";
  return {
    httpOnly: true,
    secure: env?.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: REFRESH_COOKIE_PATH,
    ...(env?.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
};

export const setRefreshCookie = (res: Response, token: string) => {
  res.cookie(REFRESH_COOKIE, token, {
    ...cookieOptions(),
    maxAge: REFRESH_TTL_MS,
  });
};

export const clearRefreshCookie = (res: Response) => {
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
};

const readCookie = (header: string | undefined, name: string) => {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== name) continue;
    const raw = part.slice(index + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
};

export const readRefreshToken = (req: AnyRequest) => {
  const body = (req.body as { refresh_token?: string } | undefined)
    ?.refresh_token;
  if (body) return { token: body, fromCookie: false };
  const cookie = readCookie(req.get("cookie"), REFRESH_COOKIE);
  return { token: cookie, fromCookie: cookie !== undefined };
};

export const requireCsrfHeader = (req: AnyRequest) => {
  if (!req.get("x-requested-with")) {
    throw ApiError.forbidden(AUTH_MESSAGE.CSRF_HEADER_MISSING, "CSRF_REQUIRED");
  }
};

export const deliverRefreshToken = <T extends { refresh_token: string }>(
  req: AnyRequest,
  res: Response,
  body: T,
) => {
  if (!isWebClient(req)) return body;
  setRefreshCookie(res, body.refresh_token);
  const { refresh_token: _omitted, ...rest } = body;
  return rest;
};
