import http from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { SlidingWindowRateLimiter } from './rate-limit.js';

const config = loadConfig();
const db = openDatabase(config.dbPath);
const rateLimiter = new SlidingWindowRateLimiter();

function runMaintenance() {
  try {
    const cutoffIso = new Date(
      Date.now() - config.vaultTtlDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const pruned = db.pruneInactiveVaults(cutoffIso);
    if (pruned > 0) {
      console.log(
        `[monthlyquran-sync] Pruned ${pruned} inactive vault(s) older than ${config.vaultTtlDays}d`
      );
    }
  } catch (err) {
    console.error('[monthlyquran-sync] Maintenance prune failed:', err);
  }
}

runMaintenance();
const pruneTimer = setInterval(runMaintenance, 60 * 60 * 1000);
pruneTimer.unref();

const handler = createApp({ config, db, rateLimiter });
const server = http.createServer(handler);

server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 65_000;

server.listen(config.port, config.host, () => {
  console.log(
    `[monthlyquran-sync] Listening on http://${config.host}:${config.port} (db=${config.dbPath}, mode=code-only)`
  );
});

function shutdown(signal) {
  console.log(`[monthlyquran-sync] Received ${signal}, shutting down...`);
  clearInterval(pruneTimer);
  rateLimiter.close();
  server.close(() => {
    try {
      db.close();
    } catch (err) {
      console.error('[monthlyquran-sync] Error closing DB:', err);
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[monthlyquran-sync] Forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
