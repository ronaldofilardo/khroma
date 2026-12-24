import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';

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
  try {
    const body: unknown = await request.json();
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
