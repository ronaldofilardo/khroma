import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  queryCoordenadorOverviewSummaryTx,
  queryFuncionarioOverviewSummaryTx,
  queryIntegratorOverviewSummaryTx,
} from './painel-overview-summary-repository';

const mockTx = {
  consumerAccount: { count: vi.fn() },
  contractItem: { count: vi.fn(), groupBy: vi.fn() },
  lead: { count: vi.fn(), groupBy: vi.fn() },
  organization: { findMany: vi.fn() },
  dddRoute: { findMany: vi.fn() },
} as unknown as TenantTransaction;

const coordSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1',
  organizationId: 'org-1',
  email: 'c@khroma.local',
  role: 'COORDENADOR', scope: scopeFromRole('COORDENADOR'),
};

describe('painel-overview-summary-repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resume visão do integrador', async () => {
    vi.mocked(mockTx.consumerAccount.count).mockResolvedValue(4);
    vi.mocked(mockTx.contractItem.count).mockResolvedValue(9);
    vi.mocked(mockTx.lead.count).mockResolvedValue(2);
    expect(await queryIntegratorOverviewSummaryTx(mockTx, 'org-1')).toEqual({
      accountsCount: 4,
      activeAssetsCount: 9,
      openLeadsCount: 2,
    });
  });

  it('resume visão do funcionário agrupando ativos ligados e pendentes', async () => {
    vi.mocked(mockTx.consumerAccount.count).mockResolvedValue(3);
    vi.mocked(mockTx.contractItem.groupBy).mockResolvedValue([
      { status: 'LIGADO', _count: { _all: 5 } },
      { status: 'DESLIGADO', _count: { _all: 2 } },
    ] as never);
    expect(await queryFuncionarioOverviewSummaryTx(mockTx, 'org-1')).toEqual({
      accountsCount: 3,
      activeAssetsCount: 5,
      pendingAssetsCount: 2,
    });
  });

  it('resume visão do coordenador com rotas DDD, sem rotas DDD e para SUPORTE', async () => {
    vi.mocked(mockTx.organization.findMany).mockResolvedValue([{ id: 'int-1' }] as never);
    vi.mocked(mockTx.dddRoute.findMany).mockResolvedValueOnce([{ ddd: '11' }] as never);
    vi.mocked(mockTx.lead.groupBy).mockResolvedValue([
      { status: 'NEW', _count: { _all: 2 } },
      { status: 'CONVERTED', _count: { _all: 3 } },
      { status: 'DISCARDED', _count: { _all: 1 } },
    ] as never);

    expect(await queryCoordenadorOverviewSummaryTx(mockTx, coordSession)).toEqual({
      totalLeads: 6,
      openLeads: 2,
      convertedLeads: 3,
    });

    vi.mocked(mockTx.dddRoute.findMany).mockResolvedValueOnce([]);
    await queryCoordenadorOverviewSummaryTx(mockTx, coordSession);

    await queryCoordenadorOverviewSummaryTx(mockTx, { ...coordSession, role: 'SUPORTE', scope: 'SUPORTE' });
    expect(mockTx.lead.groupBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: undefined }),
    );
  });
});
