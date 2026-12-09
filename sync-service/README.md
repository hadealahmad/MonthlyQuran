# monthlyquran-sync-service

Lightweight, code-only (zero-email, zero-account, zero-PII) cloud sync microservice for **MonthlyQuran**, hosted at `https://mqsync.hadealahmad.com`.

Built on Node.js 22 (`node:http`, `node:crypto`) and `better-sqlite3` (WAL mode).

## Endpoints

- `GET /healthz` — Health status and vault count.
- `POST /v1/vault` — Create a new vault (optional `{ payload }`), returning `{ syncKey, version: 1, updatedAt, payload }`.
- `GET /v1/vault` — Fetch vault (`Authorization: Bearer MQ-XXXX-XXXX-XXXX-XXXX`).
- `PUT /v1/vault` — Replace or deterministically merge vault (`{ baseVersion?, payload }`).
- `DELETE /v1/vault` — Permanently delete vault.

## Coolify Deployment

1. Point `A` record for `mqsync.hadealahmad.com` to your Coolify VPS IP.
2. Create a new Dockerfile / Docker Compose resource pointing to `sync-service/`.
3. Set environment variable `SERVER_PEPPER` (`openssl rand -hex 32`) and attach a persistent volume to `/data`.
4. Set domain to `https://mqsync.hadealahmad.com` (port `3000`).

## Local Development & Tests

```bash
npm install
SERVER_PEPPER="$(openssl rand -hex 32)" npm start
npm test
```
