/**
 * Rate limit em memória por janela deslizante (R-36, SB-10).
 * Suficiente para uma instância. Em produção com múltiplas instâncias,
 * trocar o store por Redis declarado em docs/ste-dev.md.
 */

type Bucket = {
  hits: number[];
};

const buckets = new Map<string, Bucket>();

type RateLimitRule = {
  readonly key: string;
  readonly limit: number;
  readonly windowMs: number;
};

type RateLimitResult = {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
};

export const RATE_LIMITS = {
  login: { limit: 10, windowMs: 60_000 },
  sensitive: { limit: 10, windowMs: 60_000 },
  global: { limit: 100, windowMs: 60_000 },
} as const;

const MAX_BUCKETS = 1_000;
let lastPrunedAt = 0;
const PRUNE_INTERVAL_MS = 60_000;

function pruneExpiredBuckets(now: number, maxWindowMs: number): void {
  if (buckets.size < MAX_BUCKETS && now - lastPrunedAt < PRUNE_INTERVAL_MS) return;
  lastPrunedAt = now;
  const cutoff = now - maxWindowMs;
  for (const [key, bucket] of buckets) {
    const recent = bucket.hits.filter((timestamp) => timestamp > cutoff);
    if (recent.length === 0) buckets.delete(key);
    else buckets.set(key, { hits: recent });
  }
  // Evicção rígida (FIFO) contra rajada de chaves distintas dentro da janela.
  while (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

export function consume(rule: RateLimitRule, now = Date.now()): RateLimitResult {
  pruneExpiredBuckets(now, Math.max(rule.windowMs, RATE_LIMITS.global.windowMs));
  const bucket = buckets.get(rule.key) ?? { hits: [] };
  const windowStart = now - rule.windowMs;
  const recent = bucket.hits.filter((timestamp) => timestamp > windowStart);

  if (recent.length >= rule.limit) {
    const oldest = recent[0] ?? now;
    buckets.set(rule.key, { hits: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000)),
    };
  }

  recent.push(now);
  buckets.set(rule.key, { hits: recent });
  return {
    allowed: true,
    remaining: rule.limit - recent.length,
    retryAfterSeconds: 0,
  };
}

