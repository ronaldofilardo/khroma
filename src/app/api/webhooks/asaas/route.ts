import { NextResponse } from 'next/server';
import { processAsaasEvent } from '@/modules/billing/server/asaas-webhook-service';
import { isAsaasWebhookAuthorized } from '@/modules/billing/server/asaas-webhook-auth';
import { AppError } from '@/server/errors';

/**
 * Webhook Asaas (R-30, R-31):
 * - Validação de integridade HMAC-SHA256 sobre raw body e timingSafeEqual.
 * - Idempotência por event_id (AsaasEvent).
 * - Consulta ativa (fetch-back) no serviço antes de efetuar mutação contábil.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'unreadable_body' }, { status: 400 });
  }

  const authorized = isAsaasWebhookAuthorized(rawBody, {
    signature: request.headers.get('x-asaas-signature'),
    token: request.headers.get('x-asaas-webhook-token') ?? request.headers.get('asaas-access-token'),
  });

  if (!authorized) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  try {
    const result = await processAsaasEvent(payload);
    return NextResponse.json({ received: true, ...result }, { status: 200 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'processing_failed' }, { status: 500 });
  }
}
