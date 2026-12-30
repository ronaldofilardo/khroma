import { NextResponse } from 'next/server';
import { cnpjSchema } from '@/lib/cnpj';
import { createCorrelationId } from '@/lib/logger';
import { lookupCnpj } from '@/lib/lookup/cnpj-service';
import { authenticateRequest } from '@/server/authenticate';
import { RateLimitedError } from '@/server/errors';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { toHttpResponse } from '@/server/respond';

export async function GET(
  _request: Request,
  context: { params: Promise<{ cnpj: string }> },
) {
  const correlationId = createCorrelationId();
  try {
    const session = await authenticateRequest();
    const limit = await consumePersistent({ ...RATE_LIMITS.global, key: `lookup:cnpj:${session.userId}` });
    if (!limit.allowed) {
      return toHttpResponse(new RateLimitedError(limit.retryAfterSeconds), correlationId);
    }

    const { cnpj } = await context.params;
    const parsed = cnpjSchema.safeParse(cnpj);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'CNPJ inválido.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const result = await lookupCnpj(parsed.data);
    if (!result) {
      return NextResponse.json(
        { ok: false, error: 'CNPJ não encontrado.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return NextResponse.json({ ok: true, data: result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (thrown) {
    return toHttpResponse(thrown, correlationId);
  }
}
