import { PAYLOAD_LIMITS, createEmptyPayload, isPlainObject } from './validate.js';

function parseTs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function mergeConfig(serverConfig, clientConfig) {
  if (!serverConfig && !clientConfig) return null;
  if (!serverConfig) return { ...clientConfig };
  if (!clientConfig) return { ...serverConfig };

  const serverTs = parseTs(serverConfig.updated_at);
  const clientTs = parseTs(clientConfig.updated_at);
  return clientTs > serverTs ? { ...clientConfig } : { ...serverConfig };
}

function mergeTombstones(serverDeleted = {}, clientDeleted = {}, nowMs = Date.now()) {
  const cutoff = nowMs - PAYLOAD_LIMITS.tombstoneRetentionDays * 24 * 60 * 60 * 1000;
  const merged = {};

  for (const source of [serverDeleted, clientDeleted]) {
    if (!isPlainObject(source)) continue;
    for (const [id, iso] of Object.entries(source)) {
      const ts = parseTs(iso);
      if (ts <= 0 || ts < cutoff) continue;
      if (!merged[id] || ts > parseTs(merged[id])) {
        merged[id] = new Date(ts).toISOString();
      }
    }
  }

  return merged;
}

function getItemTs(item) {
  return parseTs(item?.updated_at) || parseTs(item?.archived_at) || parseTs(item?.date_memorized);
}

function mergeItems(serverItems = [], clientItems = [], mergedDeleted = {}) {
  const byId = new Map();

  for (const item of serverItems) {
    if (!item || !item.id) continue;
    byId.set(item.id, { ...item });
  }

  for (const clientItem of clientItems) {
    if (!clientItem || !clientItem.id) continue;
    const serverItem = byId.get(clientItem.id);
    if (!serverItem) {
      byId.set(clientItem.id, { ...clientItem });
      continue;
    }

    const serverTs = getItemTs(serverItem);
    const clientTs = getItemTs(clientItem);
    byId.set(clientItem.id, clientTs > serverTs ? { ...clientItem } : { ...serverItem });
  }

  const surviving = [];
  for (const [id, item] of byId.entries()) {
    const deletedTs = parseTs(mergedDeleted[id]);
    if (deletedTs > 0 && deletedTs >= getItemTs(item)) {
      continue;
    }
    surviving.push(item);
  }

  surviving.sort((a, b) => {
    const dateA = String(a.date_memorized || '');
    const dateB = String(b.date_memorized || '');
    if (dateA !== dateB) return dateA < dateB ? -1 : 1;
    return String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0;
  });

  return surviving.slice(0, PAYLOAD_LIMITS.itemsMax);
}

function mergeBacklogQueue(serverQueue, clientQueue) {
  if (!serverQueue && !clientQueue) return null;
  if (!serverQueue) return { ...clientQueue };
  if (!clientQueue) return { ...serverQueue };

  const serverTs = parseTs(serverQueue.updated_at || serverQueue.created_at);
  const clientTs = parseTs(clientQueue.updated_at || clientQueue.created_at);
  return clientTs > serverTs ? { ...clientQueue } : { ...serverQueue };
}

/**
 * Deterministically merge server and client MonthlyQuran payloads.
 *
 * @param {object} serverPayload
 * @param {object} clientPayload
 * @param {number} [nowMs]
 */
export function mergePayloads(serverPayload, clientPayload, nowMs = Date.now()) {
  const server = isPlainObject(serverPayload) ? serverPayload : createEmptyPayload();
  const client = isPlainObject(clientPayload) ? clientPayload : createEmptyPayload();

  const deleted_item_ids = mergeTombstones(
    server.deleted_item_ids,
    client.deleted_item_ids,
    nowMs
  );

  return {
    schema_version: 1,
    config: mergeConfig(server.config, client.config),
    items: mergeItems(server.items, client.items, deleted_item_ids),
    deleted_item_ids,
    backlog_queue: mergeBacklogQueue(server.backlog_queue, client.backlog_queue),
  };
}
