import { NextResponse } from 'next/server';
import { cepSchema } from '@/lib/cep';
import { createCorrelationId } from '@/lib/logger';
import { lookupCep } from '@/lib/lookup/cep-service';
import { authenticateRequest } from '@/server/authenticate';
import { RateLimitedError } from '@/server/errors';
import { consume, RATE_LIMITS } from '@/server/rate-limit';
import { toHttpResponse } from '@/server/respond';

export async function GET(
  _request: Request,
  context: { params: Promise<{ cep: string }> },
) {
  const correlationId = createCorrelationId();
  try {
    const session = await authenticateRequest();
    const limit = consume({ ...RATE_LIMITS.global, key: `lookup:cep:${session.userId}` });
    if (!limit.allowed) {
      return toHttpResponse(new RateLimitedError(limit.retryAfterSeconds), correlationId);
    }

    const { cep } = await context.params;
    const parsed = cepSchema.safeParse(cep);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'CEP inválido.' },
        { status: 400 },
      );
    }

    const result = await lookupCep(parsed.data);
    if (!result) {
      return NextResponse.json(
        { ok: false, error: 'CEP não encontrado.' },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true, data: result });
  } catch (thrown) {
    return toHttpResponse(thrown, correlationId);
  }
}
