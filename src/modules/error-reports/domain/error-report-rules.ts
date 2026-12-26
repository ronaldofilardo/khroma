import { z } from 'zod';

/**
 * Regras puras para reporte de erro sem imagem (Zero Imagem / LGPD).
 * Sanitiza rota removendo query string e limita tamanhos de texto.
 */
export const errorReportInputSchema = z.object({
  description: z.string().trim().min(5, 'Descreva brevemente o que aconteceu.').max(1000),
  route: z.string().trim().min(1).max(240),
  digest: z.string().trim().max(120).optional(),
  viewport: z.string().trim().max(40).optional(),
});

export type ErrorReportInput = z.infer<typeof errorReportInputSchema>;

export function sanitizeReportRoute(rawRoute: string): string {
  const withoutQuery = rawRoute.split('?')[0]?.split('#')[0] ?? '/';
  const normalized = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return normalized.slice(0, 200);
}

export function buildErrorReportPayload(
  input: ErrorReportInput,
  metadata: {
    readonly organizationId: string;
    readonly userId: string;
    readonly role: string;
    readonly userAgent: string | null;
    readonly correlationId: string;
    readonly reportedAt: string;
  },
) {
  return {
    description: input.description,
    route: sanitizeReportRoute(input.route),
    digest: input.digest ?? null,
    viewport: input.viewport ?? null,
    organizationId: metadata.organizationId,
    userId: metadata.userId,
    role: metadata.role,
    userAgent: metadata.userAgent?.slice(0, 240) ?? null,
    correlationId: metadata.correlationId,
    reportedAt: metadata.reportedAt,
  };
}
