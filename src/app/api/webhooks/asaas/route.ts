import { NextResponse } from 'next/server';
import { createCorrelationId } from '@/lib/logger';
import { extractTrustedClientIp } from '@/server/client-ip';
import { consume, RATE_LIMITS } from '@/server/rate-limit';
import { applyAsaasEvent } from '@/modules/billing/server/asaas-webhook-service';
import { isAsaasWebhookAuthorized } from '@/modules/billing/server/asaas-webhook-auth';
import { AppError } from '@/server/errors';

/**
 * Webhook Asaas (R-30, R-31):
 * - Rate limit, correlationId e log estruturado de erro inesperado.
 * - Validação de integridade HMAC-SHA256 sobre raw body e timingSafeEqual.
 * - Idempotência por event_id (AsaasEvent).
 * - Consulta ativa (fetch-back) no serviço antes de efetuar mutação contábil.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const correlationId = createCorrelationId();
  const baseHeaders = { 'x-correlation-id': correlationId };
  const { ip: clientIp } = extractTrustedClientIp(request.headers);
  const rate = consume({ key: `webhook:asaas:${clientIp ?? 'unknown'}`, ...RATE_LIMITS.global });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'rate_limit_exceeded' }, { status: 429, headers: { ...baseHeaders, 'Retry-After': String(rate.retryAfterSeconds) } });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'unreadable_body' }, { status: 400, headers: baseHeaders });
  }

  const authorized = isAsaasWebhookAuthorized(rawBody, {
    signature: request.headers.get('x-asaas-signature'),
    token: request.headers.get('x-asaas-webhook-token') ?? request.headers.get('asaas-access-token'),
  });
  if (!authorized) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: baseHeaders });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400, headers: baseHeaders });
  }

  try {
    const result = await applyAsaasEvent(payload);
    return NextResponse.json({ received: true, ...result }, { status: 200, headers: baseHeaders });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: error.status, headers: baseHeaders });
    }
    console.error(JSON.stringify({ event: 'asaas_webhook_failed', correlationId, message: error instanceof Error ? error.message : 'unknown' }));
    return NextResponse.json({ error: 'processing_failed' }, { status: 500, headers: baseHeaders });
  }
}
