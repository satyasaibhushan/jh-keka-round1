# Backend Service Starter (Node.js + Express)

Minimal runnable Node.js service with Express, Axios outbound HTTP client, Pino logging, and an in-memory store with a DB-like async interface.

## Run

```bash
npm install
npm run dev
```

Listens on `http://127.0.0.1:3000` (override with `PORT`).

## Test

```bash
npm test
npm run smoke
```

## Postman

Import `postman_collection.json` into Postman (uses `{{baseUrl}}` defaulting to `http://127.0.0.1:3000`).
