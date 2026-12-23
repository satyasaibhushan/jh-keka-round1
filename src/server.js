import { createApp } from "./app.js";
import { logger } from "./logger.js";

const PORT = Number(process.env.PORT || 3000);
const { app } = createApp({ logger });

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, "server_started");
});

function shutdown(signal) {
  logger.info({ signal }, "server_shutting_down");
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
