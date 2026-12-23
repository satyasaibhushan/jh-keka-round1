import crypto from "node:crypto";
import express from "express";
import { logger as defaultLogger } from "./logger.js";
import { createHttpClient } from "./httpClient.js";
import { InMemoryRepository } from "./repository.js";
import { EchoService } from "./service.js";
import { echoRequestSchema } from "./schemas.js";

export function createApp({
  logger = defaultLogger,
  httpClient = createHttpClient(),
  repository = new InMemoryRepository()
} = {}) {
  const app = express();
  const echoService = new EchoService({ repository, httpClient, logger });

  app.use(express.json({ limit: "1mb" }));

  // Attach request ID and log every request duration + status.
  app.use((req, res, next) => {
    const requestId = req.header("x-request-id") || crypto.randomUUID();
    const startedAt = Date.now();
    req.requestId = requestId;
    res.setHeader("x-request-id", requestId);

    res.on("finish", () => {
      logger.info(
        {
          requestId,
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
          durationMs: Date.now() - startedAt
        },
        "http_request"
      );
    });
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.post("/echo", async (req, res) => {
    const parsed = echoRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "validation_error",
        details: parsed.error.flatten().fieldErrors
      });
    }

    const record = await echoService.createEcho(parsed.data);
    return res.status(201).json(record);
  });

  app.get("/echo", async (_req, res) => {
    const items = await echoService.listEchoes();
    res.json({ items, count: items.length });
  });

  app.get("/echo/:id", async (req, res) => {
    const item = await echoService.getEcho(req.params.id);
    if (!item) {
      return res.status(404).json({ error: "not_found" });
    }
    return res.json(item);
  });

  // Catch malformed JSON and unexpected errors cleanly.
  app.use((err, req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "invalid_json" });
    }

    logger.error({ requestId: req.requestId, err }, "unhandled_error");
    return res.status(500).json({ error: "internal_server_error" });
  });

  return { app, repository, httpClient, echoService };
}
