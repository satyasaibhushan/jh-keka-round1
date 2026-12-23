import axios from "axios";
import { logger } from "./logger.js";

export function createHttpClient({
  baseURL,
  timeout = 3000,
  headers = {}
} = {}) {
  const client = axios.create({
    baseURL,
    timeout,
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });

  return {
    async request(config) {
      const startedAt = Date.now();
      try {
        const response = await client.request(config);
        logger.info(
          {
            method: config.method || "GET",
            url: config.url,
            status: response.status,
            durationMs: Date.now() - startedAt
          },
          "outbound_http_success"
        );
        return {
          ok: true,
          status: response.status,
          data: response.data
        };
      } catch (err) {
        const durationMs = Date.now() - startedAt;
        const isTimeout = err.code === "ECONNABORTED" || err.code === "ETIMEDOUT";
        const status = err.response?.status ?? null;

        logger.warn(
          {
            method: config.method || "GET",
            url: config.url,
            status,
            code: err.code || null,
            isTimeout,
            durationMs
          },
          "outbound_http_error"
        );

        return {
          ok: false,
          status,
          isTimeout,
          error: err.message
        };
      }
    },

    get(url, config = {}) {
      return this.request({ ...config, method: "GET", url });
    },

    post(url, data, config = {}) {
      return this.request({ ...config, method: "POST", url, data });
    }
  };
}
