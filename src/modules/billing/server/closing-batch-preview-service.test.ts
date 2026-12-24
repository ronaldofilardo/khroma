import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { previewClosingBatch } from './closing-batch-preview-service';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { findMany: vi.fn(), count: vi.fn() },
    closingReport: { findMany: vi.fn() },
    closingReportDispute: { groupBy: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('previewClosingBatch', () => {
  it('bloqueia perfil não-SUPORTE e rejeita período inválido', async () => {
    const gestor: Session = { ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' };
    await expect(previewClosingBatch(gestor, { period: '2026-12' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(previewClosingBatch(SUPORTE, { period: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('classifica elegíveis e bloqueados retornando total e flag truncated', async () => {
    mockTx.organization.findMany.mockResolvedValueOnce([
      { id: 'i-1', name: 'Int Ok', settlementDay: 10 },
      { id: 'i-2', name: 'Int Sem Dia', settlementDay: null },
    ]);
    mockTx.organization.count.mockResolvedValueOnce(505);
    mockTx.closingReport.findMany.mockResolvedValueOnce([
      { id: 'rep-1', organizationId: 'i-1', version: 1, status: 'GERADO', cutoffDate: null },
    ]);
    mockTx.closingReportDispute.groupBy.mockResolvedValueOnce([]);

    const result = await previewClosingBatch(SUPORTE, { period: '2026-12', settlementDay: 10 });
    expect(result.totalIntegrators).toBe(505);
    expect(result.truncated).toBe(true);
    expect(result.blocked.length).toBeGreaterThanOrEqual(1);
  });

  it('retorna listas vazias quando não há integradores', async () => {
    mockTx.organization.findMany.mockResolvedValueOnce([]);
    mockTx.organization.count.mockResolvedValueOnce(0);
    const result = await previewClosingBatch(SUPORTE, { period: '2026-12' });
    expect(result).toEqual({ eligible: [], blocked: [], totalIntegrators: 0, truncated: false });
  });
});
