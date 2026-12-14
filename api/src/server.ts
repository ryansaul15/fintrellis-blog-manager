import pino from "pino";
import { createContainer } from "./container.js";

async function start() {
  const { app, db, logger, port, host } = createContainer();
  try {
    await db.$queryRaw`SELECT 1`;
  } catch (error) {
    await db.$disconnect();
    throw error;
  }

  const server = app.listen(port, host, () => {
    logger.info({ port, host }, "API listening");
  });

  server.on("error", async (error: NodeJS.ErrnoException) => {
    logger.error({ code: error.code }, "API server failed");
    process.exitCode = 1;
    await db.$disconnect();
  });

  function stop() {
    server.close(async () => {
      await db.$disconnect();
    });
  }

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

start().catch((error: Error & { errorCode?: string }) => {
  pino().fatal({ errorName: error.name, code: error.errorCode, configIssue: error.message.startsWith("Invalid environment settings:") ? error.message : undefined }, "Unable to start API");
  process.exitCode = 1;
});
