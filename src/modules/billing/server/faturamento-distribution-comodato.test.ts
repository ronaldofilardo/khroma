import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './billing-test-harness';
import { getFaturamentoDistribution } from './faturamento-distribution-service';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';

const integradorSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-int-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  organizationId: 'org-int-1',
  email: 'integrador@khroma.local',
  expiresAt: new Date(),
};

beforeEach(() => {
  harness.tx = harness.createTx();
});

describe('getFaturamentoDistribution — exclusão de COMODATO', () => {
  it('desconta linhas de COMODATO de receivedFromConsumers e grossMargin do integrador', async () => {
    harness.tx.distributionRun.findMany.mockResolvedValue([]);

    const result = await getFaturamentoDistribution(
      harness.tx as unknown as TenantTransaction,
      integradorSession,
      [{ status: 'QUITADO', totalAmount: 400 }],
      [
        { status: 'PAGA', totalAmount: 1500, items: [{ amount: 500 }] },
        { status: 'PAGA', totalAmount: 1000, items: [] },
      ],
    );

    expect(result.margin).toEqual({
      paidToSupport: 400,
      receivedFromConsumers: 2000,
      grossMargin: 1600,
    });
  });
});
