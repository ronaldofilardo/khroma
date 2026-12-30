import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ingestLead } from '@/modules/leads/server/lead-ingestion-service';
import { extractTrustedClientIp } from '@/server/client-ip';
import { RateLimitedError, UnauthorizedError, ValidationError } from '@/server/errors';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { successResponse, toHttpResponse } from '@/server/respond';
import { createCorrelationId } from '@/lib/logger';

function isAuthorized(headerValue: string | null): boolean {
  const secret = process.env.LEAD_INGESTION_SECRET?.trim();
  if (!secret) return false;
  if (headerValue === null) return false;

  const given = Buffer.from(headerValue);
  const expected = Buffer.from(secret);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

export async function POST(request: Request): Promise<Response> {
  const correlationId = createCorrelationId();

  if (!isAuthorized(request.headers.get('x-khroma-lead-secret'))) {
    return toHttpResponse(new UnauthorizedError('Token de ingestão de leads inválido.'), correlationId);
  }

  const { ip: clientIp } = extractTrustedClientIp(request.headers);
  let limit;
  try {
    limit = await consumePersistent({
      ...RATE_LIMITS.sensitive,
      key: `leads:ip:${clientIp ?? 'unknown'}`,
    });
  } catch (error) {
    return toHttpResponse(error, correlationId);
  }
  if (!limit.allowed) {
    return toHttpResponse(new RateLimitedError(limit.retryAfterSeconds), correlationId);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return toHttpResponse(new ValidationError('Payload JSON inválido.'), correlationId);
  }

  try {
    const result = await ingestLead(payload, clientIp);
    return NextResponse.json(successResponse(result, 'Lead recebido com sucesso.'), {
      status: 202,
      headers: {
        'x-correlation-id': correlationId,
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const issues = error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return toHttpResponse(new ValidationError('Dados do lead inválidos.', issues), correlationId);
    }
    return toHttpResponse(error, correlationId);
  }
}
