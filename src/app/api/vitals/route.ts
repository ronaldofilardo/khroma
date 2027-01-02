import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { extractTrustedClientIp } from '@/server/client-ip';
import { consumePersistent } from '@/server/rate-limit-pg';

const MAX_PAYLOAD_BYTES = 2048;

const webVitalSchema = z.object({
  name: z.enum(['CLS', 'FCP', 'FID', 'INP', 'LCP', 'TTFB']),
  value: z.number().finite().min(0).max(600_000),
  rating: z.enum(['good', 'needs-improvement', 'poor']).optional(),
  path: z
    .string()
    .max(120)
    .regex(/^\/[a-zA-Z0-9/_-]*$/)
    .optional(),
});

/**
 * Coleta própria de Core Web Vitals (RUM, LGPD-friendly, CSP connect-src 'self').
 * Não grava PII, query strings, cookies nem banco de dados — apenas métrica técnica.
 */
export async function POST(request: Request): Promise<Response> {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_PAYLOAD_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }
  const clientIp = extractTrustedClientIp(request.headers).ip ?? 'unknown';
  const rate = await consumePersistent({ key: `vitals:ip:${clientIp}`, limit: 60, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'retry-after': String(rate.retryAfterSeconds) } },
    );
  }
  try {
    const rawText = await request.text();
    if (rawText.length > MAX_PAYLOAD_BYTES) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }
    const body: unknown = JSON.parse(rawText);
    const parsed = webVitalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid metric payload' }, { status: 400 });
    }
    logger.info('web_vital', {
      metric: parsed.data.name,
      value: Math.round(parsed.data.value * 1000) / 1000,
      rating: parsed.data.rating ?? 'unknown',
      path: parsed.data.path ?? '/',
    });
    return new Response(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: 'Malformed JSON' }, { status: 400 });
  }
}
