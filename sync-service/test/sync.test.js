import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { generateSyncKey, normalizeSyncKey } from '../src/crypto.js';
import { openDatabase } from '../src/db.js';
import { mergePayloads } from '../src/merge.js';
import { SlidingWindowRateLimiter } from '../src/rate-limit.js';

async function startTestServer() {
  const db = openDatabase(':memory:');
  const rateLimiter = new SlidingWindowRateLimiter({ cleanupIntervalMs: 0 });
  const config = {
    nodeEnv: 'test',
    serverPepper: 'test-pepper-1234567890abcdef',
    trustProxy: true,
    vaultTtlDays: 365,
    maxBodyBytes: 256 * 1024,
  };
  const app = createApp({ config, db, rateLimiter });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    async close() {
      rateLimiter.close();
      await new Promise((resolve) => server.close(resolve));
      db.close();
    },
  };
}

test('sync key generation and normalization', () => {
  const key = generateSyncKey();
  assert.match(key, /^MQ-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}(?:-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}){3}$/);
  assert.equal(normalizeSyncKey(key.toLowerCase()), key);
  assert.equal(normalizeSyncKey(key.replace(/-/g, '')), key);
  assert.equal(normalizeSyncKey(`  ${key}  `), key);
  assert.equal(normalizeSyncKey('MQ-0000-1111-OOOO-IIII'), null);
  assert.equal(normalizeSyncKey('EKBS-ABCD-EFGH-JKLM-NPQR'), null);
});

test('deterministic merge handles un-checks, concurrent items, config, and tombstones', () => {
  const server = {
    schema_version: 1,
    config: { unit_type: 'page', language: 'ar', updated_at: '2026-12-08T08:00:00.000Z' },
    items: [
      {
        id: 'item-page-1-2026-12-01',
        date_memorized: '2026-12-01',
        status: 'active',
        reviews_completed: ['1-2026-12-01', '2-2026-12-01'],
        reviews_missed: [],
        updated_at: '2026-12-08T08:00:00.000Z',
      },
      {
        id: 'item-page-2-2026-12-02',
        date_memorized: '2026-12-02',
        status: 'active',
        reviews_completed: ['1-2026-12-02'],
        reviews_missed: [],
        updated_at: '2026-12-08T08:00:00.000Z',
      },
    ],
    deleted_item_ids: {},
    backlog_queue: { updated_at: '2026-12-08T08:00:00.000Z', items: [{ item_id: 'a' }] },
  };

  const client = {
    schema_version: 1,
    config: { unit_type: 'page', language: 'en', updated_at: '2026-12-08T09:00:00.000Z' },
    items: [
      {
        // Newer timestamp un-checks station 2
        id: 'item-page-1-2026-12-01',
        date_memorized: '2026-12-01',
        status: 'active',
        reviews_completed: ['1-2026-12-01'],
        reviews_missed: [],
        updated_at: '2026-12-08T09:00:00.000Z',
      },
      {
        // Added offline on second device
        id: 'item-page-3-2026-12-03',
        date_memorized: '2026-12-03',
        status: 'active',
        reviews_completed: ['1-2026-12-03'],
        reviews_missed: [],
        updated_at: '2026-12-08T09:00:00.000Z',
      },
    ],
    deleted_item_ids: {
      // Explicitly deleted item 2 after server's last edit
      'item-page-2-2026-12-02': '2026-12-08T09:05:00.000Z',
    },
    backlog_queue: { updated_at: '2026-12-08T09:00:00.000Z', items: [] },
  };

  const merged = mergePayloads(server, client, Date.parse('2026-12-09T00:00:00.000Z'));
  assert.equal(merged.config.language, 'en');
  assert.deepEqual(merged.items.map((i) => i.id), [
    'item-page-1-2026-12-01',
    'item-page-3-2026-12-03',
  ]);
  assert.deepEqual(merged.items[0].reviews_completed, ['1-2026-12-01']);
  assert.deepEqual(merged.backlog_queue.items, []);
});

test('full HTTP vault lifecycle: create, get, put, stale merge, delete', async () => {
  const srv = await startTestServer();
  try {
    const health = await fetch(`${srv.baseUrl}/healthz`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.mode, 'code-only');
    assert.equal(health.vaults, 0);

    // Create vault
    const createRes = await fetch(`${srv.baseUrl}/v1/vault`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload: {
          config: { unit_type: 'page', language: 'ar', updated_at: '2026-12-08T08:00:00.000Z' },
          items: [
            {
              id: 'item-page-1-2026-12-01',
              date_memorized: '2026-12-01',
              status: 'active',
              reviews_completed: ['1-2026-12-01'],
              reviews_missed: [],
              updated_at: '2026-12-08T08:00:00.000Z',
            },
          ],
        },
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.syncKey.startsWith('MQ-'));
    assert.equal(created.version, 1);

    const authHeaders = {
      Authorization: `Bearer ${created.syncKey}`,
      'Content-Type': 'application/json',
    };

    // GET vault
    const getRes = await fetch(`${srv.baseUrl}/v1/vault`, { headers: authHeaders });
    assert.equal(getRes.status, 200);
    const fetched = await getRes.json();
    assert.equal(fetched.version, 1);
    assert.equal(fetched.payload.items.length, 1);

    // Clean PUT (baseVersion = 1 -> version = 2)
    const put1Res = await fetch(`${srv.baseUrl}/v1/vault`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        baseVersion: 1,
        payload: {
          config: { unit_type: 'page', language: 'ar', updated_at: '2026-12-08T08:30:00.000Z' },
          items: [
            {
              id: 'item-page-1-2026-12-01',
              date_memorized: '2026-12-01',
              status: 'active',
              reviews_completed: ['1-2026-12-01', '2-2026-12-01'],
              reviews_missed: [],
              updated_at: '2026-12-08T08:30:00.000Z',
            },
          ],
        },
      }),
    });
    assert.equal(put1Res.status, 200);
    const put1 = await put1Res.json();
    assert.equal(put1.version, 2);
    assert.equal(put1.merged, false);

    // Stale PUT from second device (baseVersion = 1 while server is 2 -> triggers merge -> version = 3)
    const put2Res = await fetch(`${srv.baseUrl}/v1/vault`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        baseVersion: 1,
        payload: {
          config: { unit_type: 'page', language: 'ar', updated_at: '2026-12-08T08:00:00.000Z' },
          items: [
            {
              id: 'item-page-2-2026-12-02',
              date_memorized: '2026-12-02',
              status: 'active',
              reviews_completed: ['1-2026-12-02'],
              reviews_missed: [],
              updated_at: '2026-12-08T09:00:00.000Z',
            },
          ],
        },
      }),
    });
    assert.equal(put2Res.status, 200);
    const put2 = await put2Res.json();
    assert.equal(put2.version, 3);
    assert.equal(put2.merged, true);
    assert.equal(put2.payload.items.length, 2);

    // DELETE vault
    const delRes = await fetch(`${srv.baseUrl}/v1/vault`, { method: 'DELETE', headers: authHeaders });
    assert.equal(delRes.status, 200);
    const afterDel = await fetch(`${srv.baseUrl}/v1/vault`, { headers: authHeaders });
    assert.equal(afterDel.status, 404);
  } finally {
    await srv.close();
  }
});
