import axios from "axios";
import { logger } from "./logger.js";

// Outbound HTTP client for calling external APIs / webhooks.
export function createHttpClient({ baseURL, timeout = 3000, headers = {} } = {}) {
  const client = axios.create({
    baseURL,
    timeout,
    headers: { "Content-Type": "application/json", ...headers }
  });

  async function send(method, url, data, config = {}) {
    const start = Date.now();
    try {
      const res = await client.request({ method, url, data, ...config });
      logger.info({ method, url, status: res.status, ms: Date.now() - start }, "outbound_http");
      return { ok: true, status: res.status, data: res.data };
    } catch (err) {
      const isTimeout = err.code === "ECONNABORTED" || err.code === "ETIMEDOUT";
      const status = err.response?.status ?? null;
      logger.warn({ method, url, status, isTimeout, ms: Date.now() - start }, "outbound_http_failed");
      return { ok: false, status, isTimeout, error: err.message };
    }
  }

  return {
    get: (url, config) => send("GET", url, undefined, config),
    post: (url, data, config) => send("POST", url, data, config)
  };
}
