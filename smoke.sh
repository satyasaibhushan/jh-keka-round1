#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

echo "==> GET /health"
curl -fsS "$BASE_URL/health"
echo ""

echo "==> POST /echo (valid)"
curl -fsS -X POST "$BASE_URL/echo" \
  -H "Content-Type: application/json" \
  -d '{"message":"hello"}'
echo ""

echo "==> GET /echo"
curl -fsS "$BASE_URL/echo"
echo ""

echo "==> POST /echo (validation error expected: 400)"
curl -sS -w "\nHTTP %{http_code}\n" -X POST "$BASE_URL/echo" \
  -H "Content-Type: application/json" \
  -d '{"message":""}'
