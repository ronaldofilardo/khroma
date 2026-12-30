import { NextResponse, type NextRequest } from 'next/server';
import { isOriginAllowed } from '@/server/cors';
import { THEME_INIT_SCRIPT_SHA256 } from '@/design-system/theme/theme-init-script-hash';

/**
 * Borda de rede (R-42, SB-13).
 * Requisição de escrita com Origin fora da allowlist é rejeitada antes da aplicação.
 * Requisição sem Origin (curl, webhook, server-to-server) não é bloqueada aqui:
 * webhooks autenticam por HMAC na própria rota (R-30) e não por CORS.
 */

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * CSP estrita com nonce por requisição + hash SHA-256 de THEME_INIT_SCRIPT (R-42, SB-46).
 * `/termos` e `/privacidade` agora são rotas privadas dinâmicas com sessão obrigatória.
 */
function buildContentSecurityPolicy(nonce: string): string {
  const scriptDirectives = [
    "script-src 'self'",
    `'nonce-${nonce}'`,
    `'sha256-${THEME_INIT_SCRIPT_SHA256}'`,
    ...(process.env.NODE_ENV !== 'production' ? ["'unsafe-eval'"] : []),
  ];

  return [
    "default-src 'self'",
    scriptDirectives.join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://tile.openstreetmap.org",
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

  const configuredAppUrl = process.env.APP_URL?.trim();
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  const fallbackOrigin = host ? `${proto}://${host}` : request.nextUrl.origin;
  const requestOrigin = configuredAppUrl && configuredAppUrl.length > 0 ? new URL(configuredAppUrl).origin : fallbackOrigin;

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
  if (request.nextUrl.pathname.startsWith('/painel')) {
    response.headers.set('Cache-Control', 'no-store, max-age=0, must-revalidate');
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
