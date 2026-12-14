import pino from "pino";
import { z } from "zod";
import { createApp } from "./app.js";
import { createDatabase } from "./database.js";
import { PostService } from "./posts/post-service.js";
import { PrismaPostRepository } from "./posts/prisma-post-repository.js";

const environment = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  HOST: z.string().default("127.0.0.1"),
  CORS_ORIGINS: z.string().default("http://localhost:5173,http://127.0.0.1:5173"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).default("info"),
  TRUST_LOCAL_PROXY: z.enum(["true", "false"]).default("false"),
});

export function createContainer() {
  const parsed = environment.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment settings: ${parsed.error.issues.map(({ path }) => path.join(".")).join(", ")}`);
  }
  const config = parsed.data;
  const db = createDatabase(config.DATABASE_URL);
  const logger = pino({ level: config.LOG_LEVEL });
  const postService = new PostService(new PrismaPostRepository(db));
  const app = createApp({
    postService,
    logger,
    allowedOrigins: config.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
    trustLocalProxy: config.TRUST_LOCAL_PROXY === "true",
  });

  return { app, db, logger, port: config.PORT, host: config.HOST };
}
