import crypto, { randomInt } from "node:crypto";
import express from "express";
import { logger as defaultLogger } from "./logger.js";
import { createHttpClient } from "./httpClient.js";
import { createStore } from "./store.js";
import { callNumbers, SEVERITY_TYPES } from "./config.js";
import { createIncident, getIncidents } from "./incidentService.js";

export function createApp({
  logger = defaultLogger,
  httpClient = createHttpClient(),
  store = createStore()
} = {}) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      logger.info({ method: req.method, path: req.originalUrl, status: res.statusCode, ms: Date.now() - start }, "request");
    });
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.post("/echo", async (req, res) => {
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message) {
      return res.status(400).json({ error: "message is required" });
    }

    const record = await store.save({
      id: crypto.randomUUID(),
      message,
      createdAt: new Date().toISOString()
    });
    return res.status(201).json(record);
  });

  app.get("/echo", async (_req, res) => {
    const items = await store.list();
    res.json({ items, count: items.length });
  });

  app.get("/echo/:id", async (req, res) => {
    const item = await store.findById(req.params.id);
    if (!item) return res.status(404).json({ error: "not_found" });
    return res.json(item);
  });

  app.post("/alert", async (req, res) => {
    const { serviceId, severity, title } = req.body ?? {};

    //validate request 
    if (!Object.values(SEVERITY_TYPES).includes(severity)) {
      return res.status(400).json({ error: "INVALID INPUT" });
    }
    
    const incident = await createIncident(req.body);

    return res.status(201).json(incident);
  });

  app.get("/incident", async (req, res) => {
    res.json(await getIncidents(req.query?.status))
  });

  app.post("/exotel/v1/calls", async (req, res) => {
    const { callNumber,message } = req.body ?? {};

    //validate request 
    if (!callNumber || !message || !Object.values(callNumbers).includes(callNumber)) {
      return res.status(400).json({ error: "INVALID INPUT" });
    }

    //TODO: exetrnal call

    return res.status(201).json({
      "callSid": "CA-"+randomInt(10000),
      "status": "queued"
    });
  });

  
  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "invalid_json" });
    }
    logger.error({ err }, "unhandled_error");
    return res.status(500).json({ error: "internal_server_error" });
  });

  return { app, store, httpClient };
}
