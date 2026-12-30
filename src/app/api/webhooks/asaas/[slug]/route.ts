import { NextResponse } from 'next/server';
import { createCorrelationId, logger } from '@/lib/logger';
import { extractTrustedClientIp } from '@/server/client-ip';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { AppError } from '@/server/errors';
import { toHttpResponse } from '@/server/respond';
import { AsaasApiError } from '@/modules/billing/server/integrator-asaas-http';
import { processIntegratorAsaasWebhook } from '@/modules/billing/server/integrator-asaas-webhook-service';

type RouteContext = {
  readonly params: Promise<{ readonly slug: string }>;
};

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const correlationId = createCorrelationId();
  const baseHeaders = { 'x-correlation-id': correlationId };
  const { ip: clientIp } = extractTrustedClientIp(request.headers);
  let rate;
  try {
    rate = await consumePersistent({ key: `webhook:integrator-asaas:${clientIp ?? 'unknown'}`, ...RATE_LIMITS.global });
  } catch (error) {
    return toHttpResponse(error, correlationId);
  }
  if (!rate.allowed) {
    return NextResponse.json({ error: 'rate_limit_exceeded' }, { status: 429, headers: { ...baseHeaders, 'Retry-After': String(rate.retryAfterSeconds) } });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'unreadable_body' }, { status: 400, headers: baseHeaders });
  }

  const { slug } = await context.params;
  if (!slug || slug.length < 16) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: baseHeaders });
  }

  try {
    const result = await processIntegratorAsaasWebhook({
      slug,
      accessToken: request.headers.get('asaas-access-token'),
      rawBody,
    });
    return NextResponse.json({ received: true, ...result }, { status: 200, headers: baseHeaders });
  } catch (error) {
    if (error instanceof AsaasApiError && error.isTransient) {
      return NextResponse.json({ error: 'upstream_transient' }, { status: 503, headers: baseHeaders });
    }
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: error.status, headers: baseHeaders });
    }
    logger.error('integrator_asaas_webhook_failed', {
      correlationId,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    return NextResponse.json({ error: 'processing_failed' }, { status: 500, headers: baseHeaders });
  }
}
