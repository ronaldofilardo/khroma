import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import { ForbiddenError, NotFoundError } from '@/server/errors';

const txMock = {
  organization: { findMany: vi.fn() },
  integratorAsaasAccount: { findMany: vi.fn() },
  closingReport: { findMany: vi.fn() },
  closingReportDispute: { groupBy: vi.fn() },
  consumerAccount: { findMany: vi.fn() },
  accessBlock: { findMany: vi.fn() },
  dddRoute: { findMany: vi.fn() },
  lead: { count: vi.fn() },
  $queryRaw: vi.fn(),
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));

import { getGestorIntegratorHealthDetail, getGestorPortfolioHealth } from './gestor-health-read-service';

const MGR_ID = '11111111-1111-4111-8111-111111111111';
const INT_ID = '22222222-2222-4222-8222-222222222222';
const CON_ID = '33333333-3333-4333-8333-333333333333';
const NOW = new Date('2026-12-20T15:00:00Z');

const gestorSession: Session = {
  sessionId: 's1', userId: 'u1', organizationId: MGR_ID, role: 'GESTOR', scope: 'GESTOR',
  email: 'gestor@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};
const coordSession: Session = { ...gestorSession, role: 'COORDENADOR', scope: scopeFromRole('COORDENADOR') };

describe('gestor-health-read-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.organization.findMany.mockResolvedValue([
      { id: INT_ID, name: 'Alpha Tech', paymentFlow: 'DIRETO', usesAsaas: true },
    ]);
    txMock.integratorAsaasAccount.findMany.mockResolvedValue([
      { organizationId: INT_ID, status: 'CONNECTED', lastSyncAt: new Date('2026-12-10T15:00:00Z') },
    ]);
    txMock.closingReport.findMany.mockResolvedValue([
      { organizationId: INT_ID, period: '2026-11', version: 2, status: 'QUITADO', cutoffDate: null, dueDate: null },
    ]);
    txMock.closingReportDispute.groupBy.mockResolvedValue([{ organizationId: INT_ID, _count: { _all: 1 } }]);
    txMock.consumerAccount.findMany.mockResolvedValue([
      { id: CON_ID, name: 'Condomínio Sol', organizationId: INT_ID, items: [{ status: 'LIGADO' }] },
    ]);
    txMock.accessBlock.findMany.mockResolvedValue([]);
    txMock.$queryRaw.mockResolvedValue([
      {
        id: 'c1', organizationId: INT_ID, consumerAccountId: CON_ID, channel: 'INTEGRADOR_ASAAS',
        status: 'PAGA', period: '2026-12', dueDate: new Date('2026-12-10T12:00:00Z'),
        paidAt: new Date('2026-12-09T12:00:00Z'), installmentNumber: 4, totalInstallments: 24,
        installmentLabel: 'Alpha — Sol — 4/24', settlementSource: 'ASAAS_WEBHOOK',
        lastSyncedAt: NOW, createdAt: NOW,
      },
      {
        id: 'c2', organizationId: INT_ID, consumerAccountId: CON_ID, channel: 'INTEGRADOR_ASAAS',
        status: 'VENCIDA', period: '2026-11', dueDate: new Date('2026-11-05T12:00:00Z'),
        paidAt: null, installmentNumber: 3, totalInstallments: 24,
        installmentLabel: 'Alpha — Sol — 3/24', settlementSource: null,
        lastSyncedAt: NOW, createdAt: NOW,
      },
    ]);
    txMock.dddRoute.findMany.mockResolvedValue([{ ddd: '11' }]);
    txMock.lead.count.mockResolvedValue(3);
  });

  it('agrega KPIs, alertas, semáforo e omite totalAmount do payload', async () => {
    txMock.accessBlock.findMany.mockResolvedValueOnce([{ organizationId: INT_ID, reason: 'Inadimplência B2B' }]);
    const result = await getGestorPortfolioHealth(gestorSession, NOW);

    expect(result.kpis.activeIntegratorsCount).toBe(1);
    expect(result.kpis.adherence).toEqual({ paidCount: 1, totalCount: 1, ratePercent: 100 });
    expect(result.kpis.overdue31to60Count).toBe(1);
    expect(result.kpis.activeLicensesCount).toBe(1);
    expect(result.kpis.openDisputesCount).toBe(1);
    expect(result.attention.blockedIntegratorsCount).toBe(1);
    expect(result.attention.consumersOver30DaysCount).toBe(1);
    expect(result.attention.unassignedLeadsCount).toBe(3);
    expect(result.integrators[0]?.hasActiveAccessBlock).toBe(true);
    expect(result.integrators[0]?.semaphore).toBe('VERMELHO');
    expect(result.integrators[0]?.isSyncStale).toBe(true);
    expect(JSON.stringify(result)).not.toContain('totalAmount');
    expect(JSON.stringify(result)).not.toContain('latestChargeAmount');
  });

  it('filtra leads sem ramo UNROUTED quando activeDdds está vazio', async () => {
    txMock.dddRoute.findMany.mockResolvedValue([]);
    await getGestorPortfolioHealth(gestorSession, NOW);

    expect(txMock.lead.count).toHaveBeenCalledWith({
      where: { assignedOrgId: MGR_ID, status: 'NEW' },
    });
  });

  it('filtra leads com NEW e UNROUTED pelos DDDs ativos do gestor', async () => {
    await getGestorPortfolioHealth(gestorSession, NOW);

    expect(txMock.lead.count).toHaveBeenCalledWith({
      where: {
        OR: [
          { assignedOrgId: MGR_ID, status: 'NEW' },
          { status: 'UNROUTED', ddd: { in: ['11'] } },
        ],
      },
    });
  });

  it('retorna evolução dos últimos 6 meses e lança NotFoundError fora da carteira', async () => {
    const detail = await getGestorIntegratorHealthDetail(gestorSession, INT_ID, NOW);
    expect(detail.evolution6Months).toHaveLength(6);
    expect(detail.evolution6Months[4]?.closingStatus).toBe('EM_DIA');

    txMock.organization.findMany.mockResolvedValue([]);
    await expect(getGestorIntegratorHealthDetail(gestorSession, INT_ID, NOW)).rejects.toThrow(NotFoundError);
  });

  it('bloqueia COORDENADOR com ForbiddenError', async () => {
    await expect(getGestorPortfolioHealth(coordSession, NOW)).rejects.toThrow(ForbiddenError);
    await expect(getGestorIntegratorHealthDetail(coordSession, INT_ID, NOW)).rejects.toThrow(ForbiddenError);
  });
});
