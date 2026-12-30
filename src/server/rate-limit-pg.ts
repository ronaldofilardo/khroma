import { createHmac } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { RateLimitUnavailableError } from '@/server/errors';
import { consume, type RateLimitResult, type RateLimitRule } from '@/server/rate-limit';

/**
 * Rate limit persistido no PostgreSQL para rotas críticas em serverless (multi-instância).
 * Zero serviço externo: usa o próprio Neon/PostgreSQL com upsert atômico.
 *
 * Em ambiente de teste usa o limiter local. Em produção, falha fechado se o
 * PostgreSQL não responder ou não retornar o resultado atômico esperado.
 */

type BucketRow = {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retry_after_seconds: number;
};

function hashKey(rawKey: string): string {
  const secret = process.env.RATE_LIMIT_KEY_SECRET?.trim();
  if (!secret || Buffer.byteLength(secret) < 32) {
    logger.error('rate_limit_key_secret_missing_or_weak');
    throw new RateLimitUnavailableError();
  }
  const normalized = rawKey.trim();
  if (!normalized) {
    logger.error('rate_limit_key_invalid');
    throw new RateLimitUnavailableError();
  }
  return createHmac('sha256', secret).update(normalized).digest('hex');
}

export async function consumePersistent(rule: RateLimitRule): Promise<RateLimitResult> {
  if (process.env.NODE_ENV === 'test') {
    return consume(rule);
  }

  const key = hashKey(rule.key);
  let rows: BucketRow[];
  try {
    rows = await prisma.$queryRaw<BucketRow[]>`
      SELECT allowed, remaining, retry_after_seconds
      FROM public.consume_rate_limit_bucket(
        ${key}::varchar(180),
        ${rule.limit}::integer,
        ${rule.windowMs}::integer
      )
    `;
  } catch (error) {
    logger.error('rate_limit_store_unavailable', {
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    throw new RateLimitUnavailableError();
  }

  const row = rows[0];
  if (!row) {
    logger.error('rate_limit_store_invalid_result');
    throw new RateLimitUnavailableError();
  }
  return {
    allowed: Boolean(row.allowed),
    remaining: Number(row.remaining),
    retryAfterSeconds: Number(row.retry_after_seconds),
  };
}
