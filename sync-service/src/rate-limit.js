/**
 * In-memory sliding-window rate limiter.
 */
export class SlidingWindowRateLimiter {
  constructor(options = {}) {
    this.maxEntries = options.maxEntries ?? 20_000;
    this.nowFn = options.nowFn ?? (() => Date.now());
    this.buckets = new Map();
    this.windowByPrefix = new Map();

    const cleanupIntervalMs = options.cleanupIntervalMs ?? 5 * 60 * 1000;
    if (cleanupIntervalMs > 0) {
      this._timer = setInterval(() => this.cleanup(), cleanupIntervalMs);
      this._timer.unref();
    } else {
      this._timer = null;
    }
  }

  consume(bucket, key, limit, windowMs) {
    const now = this.nowFn();
    const compositeKey = `${bucket}:${key}`;
    this.windowByPrefix.set(bucket, windowMs);

    let timestamps = this.buckets.get(compositeKey);
    if (timestamps) {
      const cutoff = now - windowMs;
      while (timestamps.length > 0 && timestamps[0] <= cutoff) {
        timestamps.shift();
      }
      if (timestamps.length === 0) {
        this.buckets.delete(compositeKey);
        timestamps = undefined;
      }
    }

    if (timestamps && timestamps.length >= limit) {
      const oldest = timestamps[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    }

    if (!timestamps) {
      if (this.buckets.size >= this.maxEntries) {
        this.cleanup();
        if (this.buckets.size >= this.maxEntries) {
          const oldestKey = this.buckets.keys().next().value;
          if (oldestKey !== undefined) this.buckets.delete(oldestKey);
        }
      }
      timestamps = [];
      this.buckets.set(compositeKey, timestamps);
    }

    timestamps.push(now);
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: Math.max(0, limit - timestamps.length),
    };
  }

  cleanup() {
    const now = this.nowFn();
    for (const [compositeKey, timestamps] of this.buckets.entries()) {
      const sepIdx = compositeKey.indexOf(':');
      const bucket = sepIdx === -1 ? '' : compositeKey.slice(0, sepIdx);
      const windowMs = this.windowByPrefix.get(bucket) ?? 15 * 60 * 1000;
      const cutoff = now - windowMs;
      while (timestamps.length > 0 && timestamps[0] <= cutoff) {
        timestamps.shift();
      }
      if (timestamps.length === 0) {
        this.buckets.delete(compositeKey);
      }
    }
  }

  close() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }
}
