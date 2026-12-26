import { describe, expect, it } from 'vitest';
import {
  buildErrorReportPayload,
  errorReportInputSchema,
  sanitizeReportRoute,
} from './error-report-rules';

describe('error-report-rules', () => {
  it('strips query string and fragment from route', () => {
    expect(sanitizeReportRoute('/painel/consumidores?id=secret#top')).toBe('/painel/consumidores');
  });

  it('rejects descriptions shorter than 5 characters', () => {
    const parsed = errorReportInputSchema.safeParse({ description: 'oi', route: '/painel' });
    expect(parsed.success).toBe(false);
  });

  it('builds sanitized payload without image fields', () => {
    const payload = buildErrorReportPayload(
      { description: 'Erro ao salvar cadastro', route: '/painel/integradores?busca=abc' },
      {
        organizationId: 'org-1',
        userId: 'user-1',
        role: 'GESTOR',
        userAgent: 'TestBrowser/1.0',
        correlationId: 'cid-1',
        reportedAt: '2026-12-25T22:00:00.000Z',
      },
    );

    expect(payload.route).toBe('/painel/integradores');
    expect(payload.digest).toBeNull();
    expect(payload.correlationId).toBe('cid-1');
  });
});
