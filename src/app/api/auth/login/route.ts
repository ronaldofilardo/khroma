import { NextResponse } from 'next/server';
import { createCorrelationId, logger } from '@/lib/logger';
import { successResponse, toHttpResponse } from '@/server/respond';
import { corsHeaders } from '@/server/cors';
import { loginWithPassword, readClientIp } from '@/modules/auth/server/login-action';
import { SESSION_COOKIE_NAME } from '@/server/session-token';
import type { AuthenticatedSessionDto } from '@/modules/auth/types';

/**
 * POST /api/auth/login — autentica e emite cookie de sessão (R-41, SB-04).
 * Entrada é `unknown` até o Zod da camada de servidor validar (R-07).
 * O DTO de saída é explícito: nenhum campo bruto do banco alcança o navegador (R-35).
 */
export async function POST(request: Request): Promise<Response> {
  const correlationId = createCorrelationId();
  const origin = request.headers.get('origin');
  const selfOrigin = new URL(request.url).origin;

  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      rawBody = null;
    }

    const clientIp = await readClientIp();
    const userAgent = request.headers.get('user-agent');
    const result = await loginWithPassword(rawBody, clientIp, userAgent?.slice(0, 512) ?? null);

    const payload: AuthenticatedSessionDto = {
      userId: result.session.userId,
      email: result.session.email,
      role: result.session.role,
      organizationId: result.session.organizationId,
    };

    const response = NextResponse.json(successResponse(payload), {
      status: 200,
      headers: {
        'x-correlation-id': correlationId,
        'cache-control': 'no-store',
        ...corsHeaders(origin, selfOrigin),
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: result.maxAgeSeconds,
    });

    return response;
  } catch (thrown) {
    logger.warn('Falha no login.', { correlationId });
    return toHttpResponse(thrown, correlationId);
  }
}

/** Preflight CORS com allowlist (R-42, SB-13). */
export function OPTIONS(request: Request): Response {
  const selfOrigin = new URL(request.url).origin;
  return new Response(null, {
    status: 204,
    headers: corsHeaders(request.headers.get('origin'), selfOrigin),
  });
}
