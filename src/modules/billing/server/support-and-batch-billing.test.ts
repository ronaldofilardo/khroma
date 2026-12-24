import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { listSupportBilling } from './support-billing';
import { generateAllClosingReports } from './closing-report-batch-service';
import { ConflictError, ValidationError } from '@/server/errors';

const genMock = vi.hoisted(() => vi.fn());
const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    closingReport: { findMany: vi.fn() },
    charge: { findMany: vi.fn() },
    operationalFeeEntry: { findMany: vi.fn() },
    organization: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('./closing-report-generation-service', () => ({ generateClosingReport: genMock }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('support-billing e closing-report-batch-service', () => {
  it('listSupportBilling retorna consolidado para SUPORTE e bloqueia GESTOR', async () => {
    mockTx.closingReport.findMany.mockResolvedValueOnce([]);
    mockTx.charge.findMany.mockResolvedValueOnce([]);
    mockTx.operationalFeeEntry.findMany.mockResolvedValueOnce([]);
    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'i-1', name: 'Int 1' }]);

    const res = await listSupportBilling(SUPORTE);
    expect(res.orgNames).toEqual({ 'i-1': 'Int 1' });
    await expect(listSupportBilling({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('generateAllClosingReports gera elegíveis, registra skipped e rejeita período inválido', async () => {
    await expect(generateAllClosingReports(SUPORTE, { period: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    mockTx.organization.findMany.mockResolvedValueOnce([
      { id: 'i-1', name: 'Int Ok' },
      { id: 'i-2', name: 'Int Skip' },
      { id: 'i-3', name: 'Int Val' },
    ]);
    genMock
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new ConflictError('Já emitido'))
      .mockRejectedValueOnce(new ValidationError('Sem dia'));

    const res = await generateAllClosingReports(SUPORTE, { period: '2026-12', settlementDay: 10 });
    expect(res.generated).toEqual(['i-1']);
    expect(res.skipped).toHaveLength(2);
    expect(res.unsyncedIntegratorIds).toEqual([]);
  });
});
