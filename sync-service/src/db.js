import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('synchronous = NORMAL');
  sqlite.pragma('busy_timeout = 5000');

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS vaults (
      key_hash     TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      version      INTEGER NOT NULL DEFAULT 1,
      created_at   TEXT NOT NULL,
      updated_at   TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_vaults_last_seen ON vaults(last_seen_at);
  `);

  const stmtInsert = sqlite.prepare(`
    INSERT INTO vaults (key_hash, payload_json, version, created_at, updated_at, last_seen_at)
    VALUES (@keyHash, @payloadJson, 1, @now, @now, @now)
  `);

  const stmtGet = sqlite.prepare(`
    SELECT key_hash, payload_json, version, created_at, updated_at, last_seen_at
    FROM vaults
    WHERE key_hash = ?
  `);

  const stmtTouch = sqlite.prepare(`
    UPDATE vaults SET last_seen_at = ? WHERE key_hash = ?
  `);

  const stmtUpdate = sqlite.prepare(`
    UPDATE vaults
    SET payload_json = @payloadJson,
        version = @version,
        updated_at = @now,
        last_seen_at = @now
    WHERE key_hash = @keyHash
  `);

  const stmtDelete = sqlite.prepare(`
    DELETE FROM vaults WHERE key_hash = ?
  `);

  const stmtCount = sqlite.prepare(`
    SELECT COUNT(*) AS count FROM vaults
  `);

  const stmtPrune = sqlite.prepare(`
    DELETE FROM vaults WHERE last_seen_at < ?
  `);

  return {
    createVault(keyHash, payload, nowIso = new Date().toISOString()) {
      stmtInsert.run({
        keyHash,
        payloadJson: JSON.stringify(payload),
        now: nowIso,
      });
      return { version: 1, updatedAt: nowIso, payload };
    },

    getVault(keyHash, touch = true) {
      const row = stmtGet.get(keyHash);
      if (!row) return null;
      if (touch) {
        stmtTouch.run(new Date().toISOString(), keyHash);
      }
      return {
        keyHash: row.key_hash,
        version: row.version,
        updatedAt: row.updated_at,
        payload: JSON.parse(row.payload_json),
      };
    },

    updateVault(keyHash, nextVersion, payload, nowIso = new Date().toISOString()) {
      stmtUpdate.run({
        keyHash,
        version: nextVersion,
        payloadJson: JSON.stringify(payload),
        now: nowIso,
      });
      return { version: nextVersion, updatedAt: nowIso, payload };
    },

    deleteVault(keyHash) {
      const info = stmtDelete.run(keyHash);
      return info.changes > 0;
    },

    getVaultCount() {
      return stmtCount.get().count;
    },

    pruneInactiveVaults(cutoffIso) {
      return stmtPrune.run(cutoffIso).changes;
    },

    close() {
      sqlite.close();
    },
  };
}
