import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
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

describe('closing-report-batch-service', () => {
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
