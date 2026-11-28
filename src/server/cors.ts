/**
 * Allowlist de CORS (R-42, SB-13).
 * Proibido `origin: true` e `origin: '*'` em aplicação autenticada.
 * As origens vivem em CORS_ALLOWED_ORIGINS e em docs/ste-dev.md.
 */

function readAllowedOrigins(): readonly string[] {
  const raw = process.env.CORS_ALLOWED_ORIGINS ?? '';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function isOriginAllowed(origin: string | null): boolean {
  if (origin === null) return false;
  return readAllowedOrigins().includes(origin);
}

/**
 * Cabeçalhos CORS por requisição. Origem não listada não recebe cabeçalho:
 * o navegador bloqueia a leitura da resposta.
 */
export function corsHeaders(origin: string | null): Record<string, string> {
  if (!isOriginAllowed(origin) || origin === null) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': 'content-type, x-correlation-id',
    'access-control-max-age': '600',
    vary: 'Origin',
  };
}
