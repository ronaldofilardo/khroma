import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { buildIntegratorAsaasFeeLines } from './closing-integrator-asaas-fee-lines';

const ORG_ID = '22222222-2222-4222-8222-222222222222';

function makeTx(rows: readonly unknown[]) {
  return { charge: { findMany: vi.fn().mockResolvedValue(rows) } };
}

describe('closing-integrator-asaas-fee-lines', () => {
  it('apura 2 parcelas pagas do mesmo cliente sem janela de data e sem expor totalAmount', async () => {
    const paidAt1 = new Date('2026-08-10T10:00:00Z');
    const paidAt2 = new Date('2026-12-05T14:30:00Z');
    const tx = makeTx([
      {
        id: 'chg-1',
        consumerAccountId: 'acc-1',
        period: '2026-08',
        paidAt: paidAt1,
        installmentLabel: 'Alpha — Condomínio Sol — Parcela 1/24 (comp. 08/2026)',
        consumerAccount: { name: 'Condomínio Sol' },
      },
      {
        id: 'chg-2',
        consumerAccountId: 'acc-1',
        period: '2026-12',
        paidAt: paidAt2,
        installmentLabel: 'Alpha — Condomínio Sol — Parcela 5/24 (comp. 12/2026)',
        consumerAccount: { name: 'Condomínio Sol' },
      },
    ]);

    const lines = await buildIntegratorAsaasFeeLines(
      tx as unknown as TenantTransaction,
      ORG_ID,
      new Set(),
    );

    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({
      type: 'FEE',
      chargeId: 'chg-1',
      amount: 2,
      unitPrice: 2,
      quantity: 1,
      feeChargePaidAt: paidAt1,
      installmentLabel: 'Alpha — Condomínio Sol — Parcela 1/24 (comp. 08/2026)',
    });
    expect(lines[1]?.chargeId).toBe('chg-2');
    expect(tx.charge.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          organizationId: ORG_ID,
          channel: 'INTEGRADOR_ASAAS',
          isSandbox: false,
          status: 'PAGA',
          settlementSource: { in: ['ASAAS_WEBHOOK', 'ASAAS_SYNC'] },
          deletedAt: null,
        },
      }),
    );
  });

  it('ignora parcelas já presentes em billedChargeIds', async () => {
    const tx = makeTx([
      {
        id: 'chg-already-billed',
        consumerAccountId: 'acc-1',
        period: '2026-11',
        paidAt: new Date('2026-11-10T10:00:00Z'),
        installmentLabel: 'Alpha — Parcela 4/24',
        consumerAccount: { name: 'Condomínio Sol' },
      },
      {
        id: 'chg-new',
        consumerAccountId: 'acc-2',
        period: '2026-12',
        paidAt: new Date('2026-12-10T10:00:00Z'),
        installmentLabel: null,
        consumerAccount: { name: 'Empresa Beta' },
      },
    ]);

    const lines = await buildIntegratorAsaasFeeLines(
      tx as unknown as TenantTransaction,
      ORG_ID,
      new Set(['chg-already-billed']),
    );

    expect(lines).toHaveLength(1);
    expect(lines[0]?.chargeId).toBe('chg-new');
    expect(lines[0]?.installmentLabel).toBe('Empresa Beta (2026-12)');
  });
});
