import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { consume, type RateLimitResult, type RateLimitRule } from '@/server/rate-limit';

/**
 * Rate limit persistido no PostgreSQL para rotas críticas em serverless (multi-instância).
 * Zero serviço externo: usa o próprio Neon/PostgreSQL com upsert atômico.
 *
 * Em ambiente de teste ou se o banco falhar momentaneamente, cai de forma segura
 * para o limiter em memória para não derrubar o serviço nem quebrar testes unitários.
 */

type BucketRow = {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retry_after_seconds: number;
};

const MAX_KEY_LENGTH = 180;

function normalizeKey(rawKey: string): string {
  return rawKey.trim().slice(0, MAX_KEY_LENGTH);
}

export async function consumePersistent(rule: RateLimitRule): Promise<RateLimitResult> {
  if (process.env.NODE_ENV === 'test') {
    return consume(rule);
  }

  const key = normalizeKey(rule.key);
  try {
    const rows = await prisma.$queryRaw<BucketRow[]>`
      SELECT allowed, remaining, retry_after_seconds
      FROM public.consume_rate_limit_bucket(
        ${key}::varchar(180),
        ${rule.limit}::integer,
        ${rule.windowMs}::integer
      )
    `;
    const row = rows[0];
    if (!row) {
      return consume(rule);
    }
    return {
      allowed: Boolean(row.allowed),
      remaining: Number(row.remaining),
      retryAfterSeconds: Number(row.retry_after_seconds),
    };
  } catch (error) {
    logger.warn('Fallback de rate limit para memória.', {
      key,
      error: error instanceof Error ? error.message : String(error),
    });
    return consume(rule);
  }
}
