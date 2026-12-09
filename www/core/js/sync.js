/**
 * CloudSync - Code-Only (Zero-Email, Zero-Account) Cloud Sync Client
 *
 * Syncs MonthlyQuran local data (config, items, tombstones, backlog queue)
 * across Web/PWA, Android, Chrome, and Firefox via an 80-bit random Sync Code
 * (`MQ-XXXX-XXXX-XXXX-XXXX`) against `https://mqsync.hadealahmad.com`.
 */

const CloudSync = (() => {
  const DEFAULT_SYNC_URL = 'https://mqsync.hadealahmad.com';
  const SYNC_KEY_CANONICAL_RE =
    /^MQ-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}(?:-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}){3}$/;
  const SYNC_KEY_COMPACT_RE =
    /^MQ([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})$/;
  const DEBOUNCE_PUSH_MS = 3000;
  const STALE_PULL_MS = 5 * 60 * 1000;
  const TOMBSTONE_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

  let isApplyingRemote = false;
  let syncing = false;
  let lastError = '';
  let pushTimer = null;
  let inflight = null;
  let initialized = false;

  function getBaseUrl() {
    const configured =
      typeof window !== 'undefined' && typeof window.MQ_SYNC_URL === 'string' && window.MQ_SYNC_URL
        ? window.MQ_SYNC_URL
        : DEFAULT_SYNC_URL;
    return configured.replace(/\/+$/, '');
  }

  function normalizeCode(raw) {
    if (typeof raw !== 'string') return null;
    const cleaned = raw.replace(/\s+/g, '').toUpperCase();
    if (SYNC_KEY_CANONICAL_RE.test(cleaned)) {
      return cleaned;
    }
    const stripped = cleaned.replace(/-/g, '');
    const compact = stripped.match(SYNC_KEY_COMPACT_RE);
    if (compact) {
      return `MQ-${compact[1]}-${compact[2]}-${compact[3]}-${compact[4]}`;
    }
    return null;
  }

  function maskCode(code) {
    if (!code || typeof code !== 'string') return '';
    const norm = normalizeCode(code);
    if (!norm) return '';
    const lastGroup = norm.slice(-4);
    return `MQ-••••-••••-••••-${lastGroup}`;
  }

  async function readSyncState() {
    try {
      const raw = await StorageAdapter.get(STORAGE_KEYS.SYNC_STATE);
      if (!raw) {
        return { syncKey: '', version: 0, lastSyncedAt: '', dirty: false };
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.syncKey) {
        return { syncKey: '', version: 0, lastSyncedAt: '', dirty: false };
      }
      return {
        syncKey: String(parsed.syncKey || ''),
        version: Number(parsed.version) || 0,
        lastSyncedAt: String(parsed.lastSyncedAt || ''),
        dirty: Boolean(parsed.dirty)
      };
    } catch (e) {
      return { syncKey: '', version: 0, lastSyncedAt: '', dirty: false };
    }
  }

  async function writeSyncState(next) {
    const state = {
      syncKey: String(next.syncKey || ''),
      version: Number(next.version) || 0,
      lastSyncedAt: String(next.lastSyncedAt || ''),
      dirty: Boolean(next.dirty)
    };
    await StorageAdapter.set(STORAGE_KEYS.SYNC_STATE, JSON.stringify(state));
    return state;
  }

  async function getState() {
    const st = await readSyncState();
    return {
      connected: Boolean(st.syncKey),
      syncKey: st.syncKey,
      maskedKey: maskCode(st.syncKey),
      version: st.version,
      lastSyncedAt: st.lastSyncedAt,
      dirty: st.dirty,
      syncing,
      error: lastError
    };
  }

  async function emitChange(eventName = 'mq:sync-changed') {
    if (typeof document === 'undefined' || typeof CustomEvent === 'undefined') return;
    try {
      const detail = await getState();
      document.dispatchEvent(new CustomEvent(eventName, { detail }));
    } catch (e) {
      // Ignore environments without DOM CustomEvent
    }
  }

  function parseTs(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const parsed = Date.parse(value);
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }

  function getItemTs(item) {
    return parseTs(item && item.updated_at) || parseTs(item && item.archived_at) || parseTs(item && item.date_memorized);
  }

  function mergePayloads(serverPayload, clientPayload) {
    const server = serverPayload && typeof serverPayload === 'object' ? serverPayload : {};
    const client = clientPayload && typeof clientPayload === 'object' ? clientPayload : {};
    const cutoff = Date.now() - TOMBSTONE_RETENTION_MS;

    // 1. Tombstones
    const deleted_item_ids = {};
    [server.deleted_item_ids, client.deleted_item_ids].forEach((src) => {
      if (!src || typeof src !== 'object') return;
      Object.entries(src).forEach(([id, iso]) => {
        const ts = parseTs(iso);
        if (ts <= 0 || ts < cutoff) return;
        if (!deleted_item_ids[id] || ts > parseTs(deleted_item_ids[id])) {
          deleted_item_ids[id] = new Date(ts).toISOString();
        }
      });
    });

    // 2. Config (newer updated_at wins)
    let config = null;
    if (server.config && client.config) {
      config =
        parseTs(client.config.updated_at) > parseTs(server.config.updated_at)
          ? { ...client.config }
          : { ...server.config };
    } else if (server.config) {
      config = { ...server.config };
    } else if (client.config) {
      config = { ...client.config };
    }

    // 3. Items (union by id, newer updated_at wins, tombstones win if newer)
    const byId = new Map();
    (Array.isArray(server.items) ? server.items : []).forEach((item) => {
      if (item && item.id) byId.set(item.id, { ...item });
    });
    (Array.isArray(client.items) ? client.items : []).forEach((item) => {
      if (!item || !item.id) return;
      const existing = byId.get(item.id);
      if (!existing || getItemTs(item) > getItemTs(existing)) {
        byId.set(item.id, { ...item });
      }
    });

    const items = [];
    byId.forEach((item, id) => {
      const delTs = parseTs(deleted_item_ids[id]);
      if (delTs > 0 && delTs >= getItemTs(item)) return;
      items.push(item);
    });
    items.sort((a, b) => {
      const dA = String(a.date_memorized || '');
      const dB = String(b.date_memorized || '');
      if (dA !== dB) return dA < dB ? -1 : 1;
      return String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0;
    });

    // 4. Backlog queue (newer updated_at wins)
    let backlog_queue = null;
    if (server.backlog_queue && client.backlog_queue) {
      const sTs = parseTs(server.backlog_queue.updated_at || server.backlog_queue.created_at);
      const cTs = parseTs(client.backlog_queue.updated_at || client.backlog_queue.created_at);
      backlog_queue = cTs > sTs ? { ...client.backlog_queue } : { ...server.backlog_queue };
    } else if (server.backlog_queue) {
      backlog_queue = { ...server.backlog_queue };
    } else if (client.backlog_queue) {
      backlog_queue = { ...client.backlog_queue };
    }

    return {
      schema_version: 1,
      config,
      items,
      deleted_item_ids,
      backlog_queue
    };
  }

  async function buildLocalPayload() {
    const config = await Storage.getConfig();
    const items = await Storage.getAllItems();
    const deleted_item_ids = await Storage.getDeletedItemIds();
    const backlog_queue = await Storage.getBacklogQueue();
    return {
      schema_version: 1,
      config: config || null,
      items: Array.isArray(items) ? items : [],
      deleted_item_ids: deleted_item_ids || {},
      backlog_queue: backlog_queue || null
    };
  }

  async function applyRemotePayload(payload) {
    if (!payload || typeof payload !== 'object') return false;
    isApplyingRemote = true;
    try {
      if (payload.config && typeof payload.config === 'object') {
        await StorageAdapter.set(STORAGE_KEYS.CONFIG, JSON.stringify(payload.config));
      }
      if (Array.isArray(payload.items)) {
        await StorageAdapter.set(STORAGE_KEYS.ITEMS, JSON.stringify(payload.items));
      }
      if (payload.deleted_item_ids && typeof payload.deleted_item_ids === 'object') {
        await StorageAdapter.set(
          STORAGE_KEYS.DELETED_ITEMS,
          JSON.stringify(payload.deleted_item_ids)
        );
      }
      if (payload.backlog_queue && typeof payload.backlog_queue === 'object') {
        await StorageAdapter.set(
          STORAGE_KEYS.BACKLOG_QUEUE,
          JSON.stringify(payload.backlog_queue)
        );
      } else if (payload.backlog_queue === null) {
        await StorageAdapter.remove(STORAGE_KEYS.BACKLOG_QUEUE);
      }

      if (typeof Algorithm !== 'undefined' && typeof Algorithm.invalidateCache === 'function') {
        Algorithm.invalidateCache();
      }
    } finally {
      isApplyingRemote = false;
    }

    await emitChange('mq:sync-applied');
    return true;
  }

  async function requestJson(method, path, { syncKey = '', body = null } = {}) {
    const headers = {};
    if (syncKey) {
      headers.Authorization = `Bearer ${syncKey}`;
    }
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${getBaseUrl()}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });

    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }

    if (!res.ok) {
      const err = new Error((data && data.message) || `Sync request failed (${res.status})`);
      err.status = res.status;
      err.code = (data && data.error) || 'http_error';
      throw err;
    }

    return data;
  }

  async function createVault() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      lastError = 'offline';
      await emitChange();
      return { ok: false, error: 'offline' };
    }

    syncing = true;
    lastError = '';
    await emitChange();

    try {
      const payload = await buildLocalPayload();
      const created = await requestJson('POST', '/v1/vault', { body: { payload } });
      await writeSyncState({
        syncKey: created.syncKey,
        version: created.version || 1,
        lastSyncedAt: created.updatedAt || new Date().toISOString(),
        dirty: false
      });
      syncing = false;
      await emitChange();
      return { ok: true, syncKey: created.syncKey, state: await getState() };
    } catch (err) {
      syncing = false;
      lastError = err.code || err.message || 'network_error';
      if (typeof Logger !== 'undefined') Logger.error('CloudSync.createVault failed:', err);
      await emitChange();
      return { ok: false, error: lastError, message: err.message };
    }
  }

  async function connect(rawCode, { mode = 'merge' } = {}) {
    const syncKey = normalizeCode(rawCode);
    if (!syncKey) {
      lastError = 'invalid_sync_key';
      await emitChange();
      return { ok: false, error: 'invalid_sync_key' };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      lastError = 'offline';
      await emitChange();
      return { ok: false, error: 'offline' };
    }

    syncing = true;
    lastError = '';
    await emitChange();

    try {
      const remote = await requestJson('GET', '/v1/vault', { syncKey });
      const local = await buildLocalPayload();
      const hasLocalData = Boolean(local.config) || local.items.length > 0;

      if (mode === 'replace' || !hasLocalData) {
        await applyRemotePayload(remote.payload);
        await writeSyncState({
          syncKey,
          version: remote.version || 1,
          lastSyncedAt: remote.updatedAt || new Date().toISOString(),
          dirty: false
        });
      } else {
        const merged = mergePayloads(remote.payload, local);
        await applyRemotePayload(merged);
        const pushed = await requestJson('PUT', '/v1/vault', {
          syncKey,
          body: { baseVersion: remote.version, payload: merged }
        });
        if (pushed.merged && pushed.payload) {
          await applyRemotePayload(pushed.payload);
        }
        await writeSyncState({
          syncKey,
          version: pushed.version,
          lastSyncedAt: pushed.updatedAt || new Date().toISOString(),
          dirty: false
        });
      }

      syncing = false;
      await emitChange();
      return { ok: true, syncKey, state: await getState() };
    } catch (err) {
      syncing = false;
      lastError = err.code || err.message || 'network_error';
      if (typeof Logger !== 'undefined') Logger.error('CloudSync.connect failed:', err);
      await emitChange();
      return { ok: false, error: lastError, message: err.message };
    }
  }

  async function syncNow({ force = false } = {}) {
    if (inflight) return inflight;

    inflight = (async () => {
      const st = await readSyncState();
      if (!st.syncKey) return { ok: false, skipped: true, reason: 'disconnected' };
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { ok: false, skipped: true, reason: 'offline' };
      }

      if (!force && !st.dirty && st.lastSyncedAt) {
        const elapsed = Date.now() - parseTs(st.lastSyncedAt);
        if (elapsed >= 0 && elapsed < STALE_PULL_MS) {
          return { ok: true, skipped: true, reason: 'fresh' };
        }
      }

      syncing = true;
      lastError = '';
      await emitChange();

      try {
        if (st.dirty) {
          const localPayload = await buildLocalPayload();
          const res = await requestJson('PUT', '/v1/vault', {
            syncKey: st.syncKey,
            body: { baseVersion: st.version, payload: localPayload }
          });
          if (res.merged && res.payload) {
            await applyRemotePayload(res.payload);
          }
          await writeSyncState({
            syncKey: st.syncKey,
            version: res.version,
            lastSyncedAt: res.updatedAt || new Date().toISOString(),
            dirty: false
          });
        } else {
          const remote = await requestJson('GET', '/v1/vault', { syncKey: st.syncKey });
          if (remote.version > st.version) {
            await applyRemotePayload(remote.payload);
          }
          await writeSyncState({
            syncKey: st.syncKey,
            version: Math.max(st.version, remote.version || 0),
            lastSyncedAt: new Date().toISOString(),
            dirty: false
          });
        }

        syncing = false;
        await emitChange();
        return { ok: true, state: await getState() };
      } catch (err) {
        syncing = false;
        lastError = err.code || err.message || 'network_error';
        if (typeof Logger !== 'undefined') Logger.error('CloudSync.syncNow failed:', err);
        await emitChange();
        return { ok: false, error: lastError, message: err.message };
      }
    })();

    try {
      return await inflight;
    } finally {
      inflight = null;
    }
  }

  async function markDirty() {
    if (isApplyingRemote) return;
    const st = await readSyncState();
    if (!st.syncKey) return;

    if (!st.dirty) {
      await writeSyncState({ ...st, dirty: true });
      await emitChange();
    }

    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      syncNow({ force: true });
    }, DEBOUNCE_PUSH_MS);
  }

  async function disconnect() {
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    lastError = '';
    syncing = false;
    await StorageAdapter.remove(STORAGE_KEYS.SYNC_STATE);
    await emitChange();
    return { ok: true };
  }

  async function deleteCloudVault() {
    const st = await readSyncState();
    if (!st.syncKey) return { ok: true };

    syncing = true;
    lastError = '';
    await emitChange();

    try {
      await requestJson('DELETE', '/v1/vault', { syncKey: st.syncKey });
      await disconnect();
      return { ok: true };
    } catch (err) {
      if (err.status === 404) {
        await disconnect();
        return { ok: true };
      }
      syncing = false;
      lastError = err.code || err.message || 'network_error';
      if (typeof Logger !== 'undefined') Logger.error('CloudSync.deleteCloudVault failed:', err);
      await emitChange();
      return { ok: false, error: lastError, message: err.message };
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        syncNow({ force: true });
      });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          syncNow({ force: false });
        }
      });
    }

    // Background reconcile on startup
    syncNow({ force: false });
  }

  return {
    init,
    getState,
    normalizeCode,
    maskCode,
    mergePayloads,
    createVault,
    connect,
    syncNow,
    markDirty,
    disconnect,
    deleteCloudVault,
    isApplyingRemote: () => isApplyingRemote
  };
})();

if (typeof window !== 'undefined') {
  window.CloudSync = CloudSync;
}
