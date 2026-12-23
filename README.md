# Backend Service Starter (Node.js + Express)

Minimal runnable Node.js service with Express, Zod validation, Axios outbound HTTP client, Pino structured logging, and a repository/service layered structure backed by in-memory storage.

## Run

```bash
npm install
npm run dev
```

The server listens on `http://127.0.0.1:3000` (override with `PORT`).

## Test

```bash
npm test
```

## Smoke test with cURL

With the server running in another terminal:

```bash
npm run smoke
```
