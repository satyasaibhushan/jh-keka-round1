import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createHttpClient } from "../src/httpClient.js";

test("GET /health returns ok", async () => {
  const { app } = createApp();
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
});

test("POST /echo validates, stores, and retrieves record", async () => {
  const { app } = createApp();

  const createRes = await request(app)
    .post("/echo")
    .send({ message: "hello" });

  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.message, "hello");
  assert.ok(createRes.body.id);

  const getRes = await request(app).get(`/echo/${createRes.body.id}`);
  assert.equal(getRes.status, 200);
  assert.equal(getRes.body.message, "hello");
});

test("POST /echo rejects empty message and malformed JSON", async () => {
  const { app } = createApp();

  const emptyRes = await request(app).post("/echo").send({ message: "" });
  assert.equal(emptyRes.status, 400);
  assert.equal(emptyRes.body.error, "validation_error");

  const badJsonRes = await request(app)
    .post("/echo")
    .set("Content-Type", "application/json")
    .send("{invalid");
  assert.equal(badJsonRes.status, 400);
  assert.equal(badJsonRes.body.error, "invalid_json");
});

test("outbound HTTP client handles success and timeout cleanly", async () => {
  const stub = http.createServer((req, res) => {
    if (req.url === "/ok") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: true }));
      return;
    }
    if (req.url === "/slow") {
      setTimeout(() => {
        res.writeHead(200);
        res.end("late");
      }, 300);
    }
  });

  await new Promise((resolve) => stub.listen(0, "127.0.0.1", resolve));
  const { port } = stub.address();

  try {
    const client = createHttpClient({
      baseURL: `http://127.0.0.1:${port}`,
      timeout: 80
    });

    const ok = await client.post("/ok", { ping: 1 });
    assert.equal(ok.ok, true);
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.data, { received: true });

    const timedOut = await client.get("/slow");
    assert.equal(timedOut.ok, false);
    assert.equal(timedOut.isTimeout, true);
  } finally {
    await new Promise((resolve) => stub.close(resolve));
  }
});
