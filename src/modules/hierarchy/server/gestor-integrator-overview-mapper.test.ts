import { describe, expect, it } from 'vitest';
import { mapConsumerOverviewRow, pickLatestChargeByConsumer } from './gestor-integrator-overview-mapper';

type ChargeRow = Parameters<typeof pickLatestChargeByConsumer>[0][number];
const NOW = new Date('2026-12-24T12:00:00Z');

describe('gestor-integrator-overview-mapper', () => {
  it('pickLatestChargeByConsumer seleciona a cobrança de vencimento mais recente por cliente', () => {
    const oldCharge = { consumerAccountId: 'ca-1', dueDate: new Date('2026-10-01') } as unknown as ChargeRow;
    const newCharge = { consumerAccountId: 'ca-1', dueDate: new Date('2026-12-01') } as unknown as ChargeRow;
    const map = pickLatestChargeByConsumer([oldCharge, newCharge]);
    expect(map.get('ca-1')?.dueDate).toEqual(new Date('2026-12-01'));
  });

  it('mapConsumerOverviewRow mapeia com cobrança/documento e com fallbacks nulos', () => {
    const withCharge = mapConsumerOverviewRow(
      { id: 'ca-1', name: 'Cli 1', documentEncrypted: null, phone: '(11) 99999-0000', items: [] },
      { installmentNumber: 2, totalInstallments: 12, status: 'PAGA', dueDate: new Date('2026-12-01'), settlementSource: 'ASAAS_WEBHOOK' } as unknown as ChargeRow,
      NOW,
    );
    expect(withCharge).toMatchObject({ ddd: '11', installmentNumber: 2, overdueBucket: 'EM_DIA' });

    const empty = mapConsumerOverviewRow(
      { id: 'ca-2', name: 'Cli 2', documentEncrypted: null, phone: null, items: [] },
      null,
      NOW,
    );
    expect(empty).toMatchObject({ documentMasked: '—', daysOverdue: 0, overdueBucket: 'EM_DIA', installmentNumber: null });
  });
});
