export const PAYLOAD_LIMITS = {
  itemsMax: 2000,
  tombstonesMax: 2000,
  backlogItemsMax: 1000,
  reviewsPerItemMax: 200,
  tombstoneRetentionDays: 90,
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function cleanString(value, maxLen = 256) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanIso(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : '';
}

function sanitizePlainObject(obj, depth = 0) {
  if (depth > 4 || !isPlainObject(obj)) return null;
  const out = {};
  const keys = Object.keys(obj).slice(0, 40);
  for (const key of keys) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const val = obj[key];
    if (val === null || typeof val === 'boolean' || (typeof val === 'number' && Number.isFinite(val))) {
      out[key] = val;
    } else if (typeof val === 'string') {
      out[key] = val.slice(0, 512);
    } else if (Array.isArray(val)) {
      out[key] = val.slice(0, 100).map((entry) => {
        if (entry === null || typeof entry === 'boolean' || (typeof entry === 'number' && Number.isFinite(entry))) {
          return entry;
        }
        if (typeof entry === 'string') return entry.slice(0, 256);
        if (isPlainObject(entry)) return sanitizePlainObject(entry, depth + 1);
        return null;
      }).filter((entry) => entry !== null);
    } else if (isPlainObject(val)) {
      out[key] = sanitizePlainObject(val, depth + 1);
    }
  }
  return out;
}

function sanitizeReviewList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of list) {
    if (typeof entry !== 'string') continue;
    const cleaned = entry.trim().slice(0, 64);
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
    if (out.length >= PAYLOAD_LIMITS.reviewsPerItemMax) break;
  }
  return out;
}

function sanitizeConfig(raw) {
  if (raw === null || raw === undefined) return null;
  if (!isPlainObject(raw)) {
    throw new Error('config must be an object or null');
  }
  return sanitizePlainObject(raw, 0);
}

function sanitizeItem(raw) {
  if (!isPlainObject(raw)) return null;
  const id = cleanString(raw.id, 128);
  if (!id || FORBIDDEN_KEYS.has(id)) return null;

  const item = {
    id,
    date_memorized: cleanString(raw.date_memorized, 32),
    status: cleanString(raw.status, 32) || 'active',
    reviews_completed: sanitizeReviewList(raw.reviews_completed),
    reviews_missed: sanitizeReviewList(raw.reviews_missed),
  };

  if (typeof raw.number === 'number' && Number.isFinite(raw.number)) {
    item.number = raw.number;
  }
  if (typeof raw.content_reference === 'string') {
    item.content_reference = raw.content_reference.slice(0, 256);
  } else if (isPlainObject(raw.content_reference)) {
    item.content_reference = sanitizePlainObject(raw.content_reference, 1);
  }
  if (raw.unit_type && typeof raw.unit_type === 'string') {
    item.unit_type = cleanString(raw.unit_type, 32);
  }
  if (typeof raw.unit_size === 'number' && Number.isFinite(raw.unit_size)) {
    item.unit_size = raw.unit_size;
  }
  if (raw.progression_name && typeof raw.progression_name === 'string') {
    item.progression_name = cleanString(raw.progression_name, 128);
  }
  const archivedAt = cleanIso(raw.archived_at);
  if (archivedAt) item.archived_at = archivedAt;

  const updatedAt = cleanIso(raw.updated_at);
  if (updatedAt) item.updated_at = updatedAt;

  return item;
}

function sanitizeDeletedIds(raw) {
  if (!raw || !isPlainObject(raw)) return {};
  const out = {};
  const entries = Object.entries(raw).slice(0, PAYLOAD_LIMITS.tombstonesMax);
  for (const [id, ts] of entries) {
    if (!id || FORBIDDEN_KEYS.has(id) || id.length > 128) continue;
    const iso = cleanIso(ts);
    if (iso) out[id] = iso;
  }
  return out;
}

function sanitizeBacklogQueue(raw) {
  if (raw === null || raw === undefined) return null;
  if (!isPlainObject(raw)) {
    throw new Error('backlog_queue must be an object or null');
  }
  const items = Array.isArray(raw.items)
    ? raw.items
        .slice(0, PAYLOAD_LIMITS.backlogItemsMax)
        .map((entry) => sanitizePlainObject(entry, 1))
        .filter(Boolean)
    : [];

  const queue = {
    items,
  };
  const updatedAt = cleanIso(raw.updated_at);
  if (updatedAt) queue.updated_at = updatedAt;
  const createdAt = cleanIso(raw.created_at);
  if (createdAt) queue.created_at = createdAt;
  if (typeof raw.spread_days === 'number' && Number.isFinite(raw.spread_days)) {
    queue.spread_days = raw.spread_days;
  }
  if (typeof raw.daily_capacity === 'number' && Number.isFinite(raw.daily_capacity)) {
    queue.daily_capacity = raw.daily_capacity;
  }
  return queue;
}

export function createEmptyPayload() {
  return {
    schema_version: 1,
    config: null,
    items: [],
    deleted_item_ids: {},
    backlog_queue: null,
  };
}

/**
 * Validate and sanitize an incoming MonthlyQuran sync payload.
 *
 * @param {unknown} raw
 * @returns {{ ok: true, payload: object } | { ok: false, error: string }}
 */
export function validatePayload(raw) {
  if (raw === undefined || raw === null) {
    return { ok: true, payload: createEmptyPayload() };
  }
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'payload must be a JSON object' };
  }

  try {
    const config = sanitizeConfig(raw.config);
    if (raw.items !== undefined && !Array.isArray(raw.items)) {
      return { ok: false, error: 'items must be an array' };
    }

    const items = [];
    const seenIds = new Set();
    for (const entry of raw.items || []) {
      const sanitized = sanitizeItem(entry);
      if (!sanitized || seenIds.has(sanitized.id)) continue;
      seenIds.add(sanitized.id);
      items.push(sanitized);
      if (items.length >= PAYLOAD_LIMITS.itemsMax) break;
    }

    const deleted_item_ids = sanitizeDeletedIds(raw.deleted_item_ids);
    const backlog_queue = sanitizeBacklogQueue(raw.backlog_queue);

    return {
      ok: true,
      payload: {
        schema_version: 1,
        config,
        items,
        deleted_item_ids,
        backlog_queue,
      },
    };
  } catch (err) {
    return { ok: false, error: err.message || 'Invalid payload' };
  }
}
