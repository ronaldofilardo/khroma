import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createCorrelationId } from '@/lib/logger';
import { successResponse } from '@/server/respond';
import { corsHeaders } from '@/server/cors';
import { SESSION_COOKIE_NAME, hashSessionToken } from '@/server/session-token';
import { revokeSessionByTokenHash } from '@/server/session-store';

/**
 * POST /api/auth/logout — revoga a sessão no servidor e limpa o cookie (SB-05).
 * Apagar só o cookie no cliente não é logout: a sessão precisa morrer no servidor.
 */
export async function POST(request: Request): Promise<Response> {
  const correlationId = createCorrelationId();
  const origin = request.headers.get('origin');
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token !== undefined && token.length > 0) {
    try {
      await revokeSessionByTokenHash(hashSessionToken(token));
    } catch (error) {
      console.error(JSON.stringify({ event: 'logout_revoke_failed', correlationId, message: error instanceof Error ? error.message : 'unknown' }));
    }
  }

  const response = NextResponse.json(successResponse({ revoked: true }), {
    status: 200,
    headers: { 'x-correlation-id': correlationId, ...corsHeaders(origin) },
  });

  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });

  return response;
}

export function OPTIONS(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(request.headers.get('origin')),
  });
}
