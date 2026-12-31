import { describe, it, expect, vi } from 'vitest';
import { getGestorPortfolioFinancialSummary } from './gestor-financial-360-read';
import type { Session } from '@/server/session';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: 'org-gestor-01',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Gestor Financial 360 Read (B2B)', () => {
  it('agrega fechamentos B2B e comodatos vencidos sem consultar Charge de consumidor', async () => {
    const now = new Date('2026-12-20T15:00:00Z');
    const closingFindMany = vi.fn().mockResolvedValue([
      { organizationId: 'integ-01', status: 'QUITADO', totalAmount: 1000, cutoffDate: null, dueDate: new Date('2026-12-10T12:00:00Z') },
      { organizationId: 'integ-01', status: 'GERADO', totalAmount: 250, cutoffDate: new Date('2026-12-15T12:00:00Z'), dueDate: null },
      { organizationId: 'integ-01', status: 'AGUARDANDO_PAGAMENTO', totalAmount: 300, cutoffDate: null, dueDate: new Date('2026-12-28T12:00:00Z') },
    ]);
    const comodatoGroupBy = vi.fn().mockResolvedValue([{ organizationId: 'integ-01', _count: { _all: 2 } }]);
    activeMockTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'integ-01', name: 'Integrador Alfa' }]) },
      closingReport: { findMany: closingFindMany },
      comodatoInstallment: { groupBy: comodatoGroupBy },
    };

    const result = await getGestorPortfolioFinancialSummary(buildGestorSession(), now);

    expect(result.totalB2bBilled).toBe(1550);
    expect(result.totalB2bPaid).toBe(1000);
    expect(result.totalB2bOverdue).toBe(250);
    expect(result.overdueClosingsTotalCount).toBe(1);
    expect(result.overdueComodatoTotalCount).toBe(2);
    expect(result.integrators[0]).toEqual({
      integratorId: 'integ-01',
      integratorName: 'Integrador Alfa',
      closingBilled: 1550,
      closingPaid: 1000,
      closingOverdue: 250,
      overdueClosingsCount: 1,
      overdueComodatoCount: 2,
    });
  });
});
