import { generateSyncKey, hashWithPepper, normalizeSyncKey } from './crypto.js';
import { mergePayloads } from './merge.js';
import { validatePayload } from './validate.js';

function getClientIp(req, trustProxy) {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim();
    }
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string' && realIp.trim()) {
      return realIp.trim();
    }
  }
  return req.socket?.remoteAddress || 'unknown';
}

function setSecurityAndCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function sendJson(res, statusCode, body) {
  const json = JSON.stringify(body);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(json));
  res.end(json);
}

async function readJsonBody(req, maxBytes) {
  const chunks = [];
  let total = 0;

  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }

  if (total === 0) return {};

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON body');
    err.statusCode = 400;
    throw err;
  }
}

function extractBearerKey(req) {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string') return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  return normalizeSyncKey(match[1]);
}

export function createApp({ config, db, rateLimiter }) {
  return async function handleRequest(req, res) {
    setSecurityAndCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    const ip = getClientIp(req, config.trustProxy);

    if (req.method === 'GET' && pathname === '/healthz') {
      sendJson(res, 200, {
        ok: true,
        service: 'monthlyquran-sync-service',
        mode: 'code-only',
        vaults: db.getVaultCount(),
      });
      return;
    }

    if (pathname !== '/v1/vault') {
      sendJson(res, 404, { error: 'not_found', message: 'Endpoint not found' });
      return;
    }

    if (req.method === 'POST') {
      const limit = rateLimiter.consume('vault_create', ip, 15, 60 * 60 * 1000);
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSeconds));
        sendJson(res, 429, { error: 'rate_limited', message: 'Too many vaults created. Try again later.' });
        return;
      }

      let body;
      try {
        body = await readJsonBody(req, config.maxBodyBytes);
      } catch (err) {
        sendJson(res, err.statusCode || 400, { error: 'bad_request', message: err.message });
        return;
      }

      const validated = validatePayload(body.payload);
      if (!validated.ok) {
        sendJson(res, 400, { error: 'invalid_payload', message: validated.error });
        return;
      }

      const syncKey = generateSyncKey();
      const keyHash = hashWithPepper(syncKey, config.serverPepper);
      const created = db.createVault(keyHash, validated.payload);

      sendJson(res, 201, {
        syncKey,
        version: created.version,
        updatedAt: created.updatedAt,
        payload: created.payload,
      });
      return;
    }

    // Authenticated endpoints: GET, PUT, DELETE /v1/vault
    const rate = rateLimiter.consume('vault_rw', ip, 90, 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      sendJson(res, 429, { error: 'rate_limited', message: 'Too many requests. Slow down.' });
      return;
    }

    const syncKey = extractBearerKey(req);
    if (!syncKey) {
      sendJson(res, 401, { error: 'invalid_sync_key', message: 'Missing or malformed sync code' });
      return;
    }

    const keyHash = hashWithPepper(syncKey, config.serverPepper);

    if (req.method === 'GET') {
      const vault = db.getVault(keyHash, true);
      if (!vault) {
        const failLimit = rateLimiter.consume('vault_auth_fail', ip, 25, 15 * 60 * 1000);
        if (!failLimit.allowed) {
          res.setHeader('Retry-After', String(failLimit.retryAfterSeconds));
          sendJson(res, 429, { error: 'rate_limited', message: 'Too many invalid sync code attempts.' });
          return;
        }
        sendJson(res, 404, { error: 'vault_not_found', message: 'Sync code not found' });
        return;
      }

      sendJson(res, 200, {
        version: vault.version,
        updatedAt: vault.updatedAt,
        payload: vault.payload,
      });
      return;
    }

    if (req.method === 'PUT') {
      const vault = db.getVault(keyHash, false);
      if (!vault) {
        sendJson(res, 404, { error: 'vault_not_found', message: 'Sync code not found' });
        return;
      }

      let body;
      try {
        body = await readJsonBody(req, config.maxBodyBytes);
      } catch (err) {
        sendJson(res, err.statusCode || 400, { error: 'bad_request', message: err.message });
        return;
      }

      const validated = validatePayload(body.payload);
      if (!validated.ok) {
        sendJson(res, 400, { error: 'invalid_payload', message: validated.error });
        return;
      }

      const baseVersion = Number(body.baseVersion);
      const isCleanReplace = Number.isInteger(baseVersion) && baseVersion === vault.version;
      const nextPayload = isCleanReplace
        ? validated.payload
        : mergePayloads(vault.payload, validated.payload);

      const updated = db.updateVault(keyHash, vault.version + 1, nextPayload);
      sendJson(res, 200, {
        version: updated.version,
        updatedAt: updated.updatedAt,
        payload: updated.payload,
        merged: !isCleanReplace,
      });
      return;
    }

    if (req.method === 'DELETE') {
      const deleted = db.deleteVault(keyHash);
      if (!deleted) {
        sendJson(res, 404, { error: 'vault_not_found', message: 'Sync code not found' });
        return;
      }
      sendJson(res, 200, { deleted: true });
      return;
    }

    sendJson(res, 405, { error: 'method_not_allowed', message: 'Method not allowed' });
  };
}
