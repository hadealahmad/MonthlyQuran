import path from 'node:path';

export function loadConfig(env = process.env) {
  const isProd = env.NODE_ENV === 'production';
  const serverPepper = (env.SERVER_PEPPER || '').trim();

  if (isProd && serverPepper.length < 16) {
    throw new Error('SERVER_PEPPER must be set to at least 16 characters in production.');
  }

  return {
    nodeEnv: env.NODE_ENV || 'development',
    port: Number(env.PORT) || 3000,
    host: env.HOST || '0.0.0.0',
    dbPath: env.DB_PATH || path.resolve(process.cwd(), 'sync.sqlite3'),
    serverPepper: serverPepper || 'dev-insecure-pepper-do-not-use-in-prod',
    trustProxy: String(env.TRUST_PROXY ?? 'true').toLowerCase() !== 'false',
    vaultTtlDays: Math.max(30, Number(env.VAULT_TTL_DAYS) || 365),
    maxBodyBytes: 256 * 1024,
  };
}
