import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Logger } from "pino";
import { errorHandler, HttpProblem } from "./problem.js";
import { createPostRoutes } from "./posts/post-routes.js";
import type { PostService } from "./posts/post-service.js";

type AppDependencies = {
  postService: PostService;
  logger: Logger;
  allowedOrigins: readonly string[];
  trustLocalProxy?: boolean;
};

export function createApp({ postService, logger, allowedOrigins, trustLocalProxy }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  if (trustLocalProxy) app.set("trust proxy", 1);

  app.use((req, res, next) => {
    const requestId = randomUUID();
    const log = logger.child({ requestId });
    const start = performance.now();
    res.locals.requestId = requestId;
    res.locals.log = log;
    res.setHeader("X-Request-Id", requestId);
    res.setHeader("Cache-Control", "no-store");
    res.once("finish", () => {
      log.info({
        method: req.method,
        route: req.route?.path,
        status: res.statusCode,
        durationMs: Math.round(performance.now() - start),
      }, "Request completed");
    });
    next();
  });

  app.use(helmet());
  app.use(cors({
    origin: [...allowedOrigins],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    exposedHeaders: ["Location", "X-Request-Id"],
  }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api", rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new HttpProblem(429, "rate_limited", "Too many requests", "Wait a minute and try again."));
    },
  }));

  app.use(express.json({ limit: "128kb" }));
  app.use("/api/posts", createPostRoutes(postService));
  app.use((_req, _res, next) => {
    next(new HttpProblem(404, "route_not_found", "Route not found", "The requested API endpoint could not be found."));
  });
  app.use(errorHandler);

  return app;
}
