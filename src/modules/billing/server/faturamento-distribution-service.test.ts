import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './billing-test-harness';
import { getFaturamentoDistribution } from './faturamento-distribution-service';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';

const suporteSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-sup-1',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  organizationId: 'org-sup-1',
  email: 'suporte@khroma.local',
  expiresAt: new Date(),
};

const integradorSession: Session = {
  ...suporteSession,
  userId: 'user-int-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  organizationId: 'org-int-1',
};

beforeEach(() => {
  harness.tx = harness.createTx();
});

describe('faturamento-distribution-service', () => {
  it('retorna linhas e taxa fora da base para o SUPORTE', async () => {
    harness.tx.distributionRun.findMany.mockResolvedValue([
      {
        id: 'run-1',
        productName: 'Monitoramento Residencial',
        feeExcludedAmount: 240,
        lines: [
          {
            id: 'line-1',
            actor: 'SUPORTE',
            role: 'Detentor',
            sharePercent: 0.4,
            baseAmount: 10000,
            amount: 4000,
            status: 'PAGO',
          },
        ],
      },
    ]);

    const result = await getFaturamentoDistribution(
      harness.tx as unknown as TenantTransaction,
      suporteSession,
      [],
      [],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.feeExcludedTotal).toBe(240);
    expect(result.margin).toBeNull();
  });

  it('calcula margem comercial para o INTEGRADOR', async () => {
    harness.tx.distributionRun.findMany.mockResolvedValue([]);

    const result = await getFaturamentoDistribution(
      harness.tx as unknown as TenantTransaction,
      integradorSession,
      [{ status: 'QUITADO', totalAmount: 1200 }],
      [{ status: 'PAGA', totalAmount: 3000 }],
    );

    expect(result.margin).toEqual({
      paidToSupport: 1200,
      receivedFromConsumers: 3000,
      grossMargin: 1800,
    });
  });
});
