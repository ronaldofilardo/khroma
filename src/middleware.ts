import { NextResponse, type NextRequest } from 'next/server';
import { isOriginAllowed } from '@/server/cors';

/**
 * Borda de rede (R-42, SB-13).
 * Requisição de escrita com Origin fora da allowlist é rejeitada antes da aplicação.
 * Requisição sem Origin (curl, webhook, server-to-server) não é bloqueada aqui:
 * webhooks autenticam por HMAC na própria rota (R-30) e não por CORS.
 */

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * CSP com nonce por requisição (R-42, SB-46).
 * O Next assina com o nonce os scripts inline que carrega (flight data e flush
 * de suspense); sem isso o `script-src 'self'` bloqueia a hidratação inteira.
 * O nonce é gerado aqui e colocado nos headers da requisição, de onde o App
 * Router o lê (parseRequestHeaders) para aplicar aos scripts.
 */
function buildContentSecurityPolicy(nonce: string): string {
  const scriptDirectives = [
    "script-src 'self'",
    `'nonce-${nonce}'`,
    // O webpack do `next dev` avalia módulos com eval; em produção não.
    ...(process.env.NODE_ENV !== 'production' ? ["'unsafe-eval'"] : []),
  ];

  return [
    "default-src 'self'",
    scriptDirectives.join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function middleware(request: NextRequest): NextResponse {
  const origin = request.headers.get('origin');
  const isWrite = WRITE_METHODS.has(request.method);

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  const requestOrigin = host ? `${proto}://${host}` : request.nextUrl.origin;

  if (isWrite && origin !== null && !isOriginAllowed(origin, requestOrigin)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'FORBIDDEN', message: 'Origem não autorizada.' },
      },
      { status: 403 },
    );
  }

  const nonce = crypto.randomUUID();
  const contentSecurityPolicy = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('content-security-policy', contentSecurityPolicy);
  requestHeaders.set('x-nonce', nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', contentSecurityPolicy);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
