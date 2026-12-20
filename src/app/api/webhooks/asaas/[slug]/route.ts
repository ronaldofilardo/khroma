import { NextResponse } from 'next/server';
import { AppError } from '@/server/errors';
import { AsaasApiError } from '@/modules/billing/server/integrator-asaas-http';
import { processIntegratorAsaasWebhook } from '@/modules/billing/server/integrator-asaas-webhook-service';

type RouteContext = {
  readonly params: Promise<{ readonly slug: string }>;
};

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'unreadable_body' }, { status: 400 });
  }

  const { slug } = await context.params;
  if (!slug || slug.length < 16) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const result = await processIntegratorAsaasWebhook({
      slug,
      accessToken: request.headers.get('asaas-access-token'),
      rawBody,
    });
    return NextResponse.json({ received: true, ...result }, { status: 200 });
  } catch (error) {
    if (error instanceof AsaasApiError && error.isTransient) {
      return NextResponse.json({ error: 'upstream_transient' }, { status: 503 });
    }
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'processing_failed' }, { status: 500 });
  }
}
