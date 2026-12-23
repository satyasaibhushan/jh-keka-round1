import { createApp } from "./app.js";
import { logger } from "./logger.js";

const PORT = Number(process.env.PORT || 3000);
const { app } = createApp({ logger });

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, "server_started");
});

process.on("SIGINT", () => server.close(() => process.exit(0)));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
