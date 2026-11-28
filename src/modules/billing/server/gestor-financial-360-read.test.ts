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

describe('Gestor Financial 360 Read', () => {
  it('calcula faturamento, recebimento, inadimplencia e comissao master', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({ commissionPercent: 10 }),
        findMany: vi.fn().mockResolvedValue([
          { id: 'integ-01', name: 'Integrador Alfa' },
        ]),
      },
      charge: {
        findMany: vi.fn().mockResolvedValue([
          { organizationId: 'integ-01', status: 'PAGA', totalAmount: 1000 },
          { organizationId: 'integ-01', status: 'VENCIDA', totalAmount: 200 },
          { organizationId: 'integ-01', status: 'EMITIDA', totalAmount: 300 },
        ]),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await getGestorPortfolioFinancialSummary(session);

    expect(result.totalPortfolioBilled).toBe(1500);
    expect(result.totalPortfolioReceived).toBe(1000);
    expect(result.totalPortfolioOverdue).toBe(200);
    expect(result.overdueChargesTotalCount).toBe(1);
    expect(result.gestorCommissionPercent).toBe(10);
    expect(result.gestorEstimatedCommission).toBe(100);
    expect(result.integrators.length).toBe(1);
    expect(result.integrators[0]?.integratorName).toBe('Integrador Alfa');
    expect(result.integrators[0]?.totalReceived).toBe(1000);
  });
});
