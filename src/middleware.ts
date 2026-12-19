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
const STATIC_PUBLIC_PATHS = new Set(['/termos', '/privacidade']);

/**
 * CSP por rota (R-42, SB-46):
 * - Rotas estáticas somente-leitura (/termos, /privacidade — sem formulário,
 *   sem sessão): usam 'unsafe-inline' apenas porque o Next.js 15 emite scripts
 *   inline `self.__next_f.push(...)` sem nonce no HTML estático.
 * - Demais rotas (/entrar, /painel/*, /academy/*, /, /api/*): CSP estrita com
 *   nonce por requisição + hash SHA-256 de THEME_INIT_SCRIPT (zero unsafe-inline).
 */
function buildContentSecurityPolicy(nonce: string | null): string {
  const scriptDirectives = nonce
    ? [
        "script-src 'self'",
        `'nonce-${nonce}'`,
        `'sha256-${THEME_INIT_SCRIPT_SHA256}'`,
        // O webpack do `next dev` avalia módulos com eval; em produção não.
        ...(process.env.NODE_ENV !== 'production' ? ["'unsafe-eval'"] : []),
      ]
    : ["script-src 'self' 'unsafe-inline'"];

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

  const isStaticPublic = STATIC_PUBLIC_PATHS.has(request.nextUrl.pathname);
  const nonce = isStaticPublic ? null : crypto.randomUUID();
  const contentSecurityPolicy = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('content-security-policy', contentSecurityPolicy);
  if (nonce) {
    requestHeaders.set('x-nonce', nonce);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', contentSecurityPolicy);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
