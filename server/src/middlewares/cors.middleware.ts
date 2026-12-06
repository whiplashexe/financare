import cors from "cors";

export const parseOrigins = (value?: string) =>
  new Set(
    (value ?? "")
      .split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  );

export const createCors = ({ origins }: { origins: Set<string> }) =>
  cors({
    origin: (origin, callback) =>
      callback(null, !origin || origins.has(origin)),
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Idempotency-Key",
      "X-Client",
      "X-Requested-With",
    ],
    exposedHeaders: ["Retry-After"],
    maxAge: 600,
  });
