import express, { type Response } from "express";
import { env } from "./config/env.js";
import { createCors, parseOrigins } from "./middlewares/cors.middleware.js";
import { notFoundMiddleware } from "./middlewares/notfound.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import setupRoutes from "./routes/index.js";

const app = express();
app.set("trust proxy", 1);
app.use(express.json());
app.use(createCors({ origins: parseOrigins(env?.WEB_ORIGINS) }));

app.get("/", (_, res: Response, __) => {
  res.status(200).json({ status: "ok" });
});

setupRoutes(app);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
