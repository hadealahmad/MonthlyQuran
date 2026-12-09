import crypto from 'node:crypto';

export const SYNC_KEY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SYNC_KEY_CANONICAL_RE =
  /^MQ-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}(?:-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}){3}$/;
const SYNC_KEY_COMPACT_RE =
  /^MQ([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})([23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4})$/;

/**
 * Generate a 16-character (80-bit) high-entropy Sync Code: MQ-XXXX-XXXX-XXXX-XXXX.
 *
 * @returns {string}
 */
export function generateSyncKey() {
  const groups = [];
  for (let g = 0; g < 4; g++) {
    let chunk = '';
    for (let i = 0; i < 4; i++) {
      chunk += SYNC_KEY_ALPHABET[crypto.randomInt(0, SYNC_KEY_ALPHABET.length)];
    }
    groups.push(chunk);
  }
  return `MQ-${groups.join('-')}`;
}

/**
 * Normalize and validate a user-provided Sync Code.
 * Strips whitespace, uppercases, accepts with or without dashes.
 *
 * @param {unknown} raw
 * @returns {string | null}
 */
export function normalizeSyncKey(raw) {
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

/**
 * Compute SHA-256(value + pepper) hex digest.
 *
 * @param {string} value
 * @param {string} pepper
 * @returns {string}
 */
export function hashWithPepper(value, pepper) {
  return crypto.createHash('sha256').update(`${value}${pepper}`, 'utf8').digest('hex');
}

/**
 * Timing-safe equality check for two UTF-8 strings.
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
