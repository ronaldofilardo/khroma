import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryFaturamentoPanelData } from './faturamento-panel-repository';

const mockTx = {
  organization: { findMany: vi.fn() },
  charge: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
  contractItem: { groupBy: vi.fn() },
  closingReport: { findMany: vi.fn() },
  operationalFeeEntry: { findMany: vi.fn() },
} as unknown as TenantTransaction;

const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('queryFaturamentoPanelData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mockTx.organization.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.charge.findMany).mockResolvedValue([{ id: 'c-1' }] as never);
    vi.mocked(mockTx.charge.count).mockResolvedValue(undefined as never);
    vi.mocked(mockTx.charge.groupBy).mockResolvedValue(undefined as never);
    vi.mocked(mockTx.contractItem.groupBy).mockResolvedValue(undefined as never);
    vi.mocked(mockTx.closingReport.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.operationalFeeEntry.findMany).mockResolvedValue([]);
  });

  it('consulta taxas operacionais para SUPORTE e aplica filtros opcionais', async () => {
    const res = await queryFaturamentoPanelData(mockTx, supportSession, ['org-1'], {
      period: '2026-12',
      chargeStatus: ['EMITIDA'],
      consumerQuery: 'Acme',
      page: 2,
      pageSize: 500,
    });
    expect(mockTx.operationalFeeEntry.findMany).toHaveBeenCalledTimes(1);
    expect(res.pagination).toMatchObject({ page: 2, pageSize: 200, totalCharges: 1, totalPages: 1 });
  });

  it('omite consulta de taxas operacionais para perfis não SUPORTE', async () => {
    const res = await queryFaturamentoPanelData(
      mockTx,
      { ...supportSession, role: 'GESTOR', scope: 'GESTOR' },
      ['org-1'],
      {},
    );
    expect(mockTx.operationalFeeEntry.findMany).not.toHaveBeenCalled();
    expect(res.feeEntries).toEqual([]);
  });
});
