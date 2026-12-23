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

  const created = await request(app).post("/echo").send({ message: "hello" });
  assert.equal(created.status, 201);
  assert.equal(created.body.message, "hello");
  assert.ok(created.body.id);

  const fetched = await request(app).get(`/echo/${created.body.id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.message, "hello");
});

test("POST /echo rejects empty message and malformed JSON", async () => {
  const { app } = createApp();

  const empty = await request(app).post("/echo").send({ message: "" });
  assert.equal(empty.status, 400);

  const badJson = await request(app)
    .post("/echo")
    .set("Content-Type", "application/json")
    .send("{invalid");
  assert.equal(badJson.status, 400);
  assert.equal(badJson.body.error, "invalid_json");
});

test("outbound HTTP client handles success and timeout", async () => {
  const stub = http.createServer((req, res) => {
    if (req.url === "/ok") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: true }));
      return;
    }
    setTimeout(() => {
      res.writeHead(200);
      res.end("late");
    }, 250);
  });

  await new Promise((resolve) => stub.listen(0, "127.0.0.1", resolve));
  const { port } = stub.address();

  try {
    const client = createHttpClient({ baseURL: `http://127.0.0.1:${port}`, timeout: 80 });

    const ok = await client.post("/ok", { ping: 1 });
    assert.equal(ok.ok, true);
    assert.deepEqual(ok.data, { received: true });

    const slow = await client.get("/slow");
    assert.equal(slow.ok, false);
    assert.equal(slow.isTimeout, true);
  } finally {
    await new Promise((resolve) => stub.close(resolve));
  }
});
