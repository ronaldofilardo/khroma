import path from 'node:path';
import type { NextConfig } from 'next';

/**
 * Cabeçalhos de segurança (R-42, SB-13, SB-15, SB-46).
 * A allowlist de CORS vive em src/server/cors.ts e em docs/ste-dev.md.
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self)' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  // A CSP não vive aqui: precisa de nonce por requisição (os scripts inline do
  // Next — flight data e flush de suspense — seriam bloqueados e a aplicação
  // não hidrataria). Ela é emitida em src/middleware.ts, que lê o nonce gerado
  // e o repassa nos headers da requisição para o App Router assinar os scripts.
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(process.cwd()),
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  serverExternalPackages: ['@node-rs/argon2'],
  logging: {
    incomingRequests: {
      ignore: [/\/api\/notifications\/unread-count/],
    },
  },
  eslint: {
    // ESLint já é gate em .github/workflows/ci.yml e scripts/verificar.sh.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Ignora arquivos de teste no build de produção; `pnpm typecheck` valida tudo.
    tsconfigPath: './tsconfig.build.json',
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
