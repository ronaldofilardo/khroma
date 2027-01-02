/**
 * Allowlist de CORS (R-42, SB-13).
 * Não habilite curingas nem reflexão irrestrita de origem em aplicação autenticada.
 * As origens vivem em CORS_ALLOWED_ORIGINS e em docs/ste-dev.md.
 */

function readAllowedOrigins(): readonly string[] {
  const raw = process.env.CORS_ALLOWED_ORIGINS ?? '';
  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (process.env.VERCEL_URL) {
    origins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  return origins;
}

export function isOriginAllowed(origin: string | null, selfOrigin?: string | null): boolean {
  if (origin === null) return false;
  if (selfOrigin && origin === selfOrigin) return true;
  return readAllowedOrigins().includes(origin);
}
