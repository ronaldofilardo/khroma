import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createCorrelationId, logger } from '@/lib/logger';
import { extractTrustedClientIp } from '@/server/client-ip';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { executeSystemTransaction } from '@/server/tenant-transaction';
import { isXeqmateApiAuthorized } from '@/modules/equipment/server/entitlement-signature';
import { verifyRealEntitlement } from '@/modules/equipment/server/entitlement-verify-service';
import { toHttpResponse } from '@/server/respond';

const querySchema = z
  .object({
    serial: z.string().trim().min(1).max(100).optional(),
    contractItemId: z.string().uuid().optional(),
  })
  .refine((data) => Boolean(data.serial || data.contractItemId), {
    message: 'Informe serial ou contractItemId.',
  });

export async function GET(request: Request): Promise<Response> {
  const correlationId = createCorrelationId();
  const baseHeaders = { 'Cache-Control': 'no-store', 'x-correlation-id': correlationId };
  const { ip: clientIp } = extractTrustedClientIp(request.headers);
  let rate;
  try {
    rate = await consumePersistent({ key: `entitlements:verify:${clientIp ?? 'unknown'}`, ...RATE_LIMITS.global });
  } catch (error) {
    return toHttpResponse(error, correlationId);
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'rate_limit_exceeded' },
      { status: 429, headers: { ...baseHeaders, 'Retry-After': String(rate.retryAfterSeconds) } },
    );
  }

  const tokenHeader = request.headers.get('x-xeqmate-token');
  if (!isXeqmateApiAuthorized(tokenHeader)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: baseHeaders });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    serial: url.searchParams.get('serial') ?? undefined,
    contractItemId: url.searchParams.get('contractItemId') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_error', details: parsed.error.flatten().fieldErrors },
      { status: 400, headers: baseHeaders },
    );
  }

  try {
    const dbStartedAt = performance.now();
    const result = await executeSystemTransaction(async (tx) => {
      return verifyRealEntitlement(tx, {
        serialNumber: parsed.data.serial,
        contractItemId: parsed.data.contractItemId,
      });
    });
    const dbDuration = (performance.now() - dbStartedAt).toFixed(1);
    return NextResponse.json(result, {
      status: 200,
      headers: { ...baseHeaders, 'Server-Timing': `db;dur=${dbDuration}` },
    });
  } catch (error) {
    logger.error('entitlement_verify_failed', {
      correlationId,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    return NextResponse.json({ error: 'processing_failed' }, { status: 500, headers: baseHeaders });
  }
}
