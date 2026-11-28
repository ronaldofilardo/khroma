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

export function consume(rule: RateLimitRule, now = Date.now()): RateLimitResult {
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

