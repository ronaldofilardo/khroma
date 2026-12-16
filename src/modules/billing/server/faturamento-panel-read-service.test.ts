import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { listFaturamentoPanel } from './faturamento-panel-read-service';
import type { Session } from '@/server/session';

const suporteSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-sup-1',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  organizationId: 'org-sup-1',
  email: 'suporte@khroma.local',
  expiresAt: new Date(FROZEN_NOW.getTime() + 3600000),
};

const gestorSession: Session = {
  ...suporteSession,
  userId: 'user-gestor-1',
  role: 'GESTOR',
  scope: 'GESTOR',
  organizationId: 'gestor-org-1',
};

beforeEach(() => {
  harness.tx = harness.createTx();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('listFaturamentoPanel', () => {
  it('retorna hierarquia e sumário para o SUPORTE', async () => {
    harness.tx.organization.findMany
      .mockResolvedValueOnce([{ id: 'int-1' }])
      .mockResolvedValueOnce([
        {
          id: 'int-1',
          name: 'Integrador Alfa',
          managerId: 'gestor-1',
          manager: { id: 'gestor-1', name: 'Gestor Sul' },
        },
      ]);
    harness.tx.charge.findMany.mockResolvedValue([
      {
        id: 'charge-1',
        organizationId: 'int-1',
        consumerAccountId: 'acc-1',
        period: '2026-11',
        dueDate: FROZEN_NOW,
        totalAmount: 150,
        channel: 'ASAAS',
        status: 'EMITIDA',
        paidAt: null,
        confirmedBy: null,
        confirmationReason: null,
        boletoSentAt: new Date('2026-11-20T10:00:00.000Z'),
        integratorReportedPaidAt: new Date('2026-11-21T10:00:00.000Z'),
        consumerAccount: { id: 'acc-1', name: 'Consumidor Exemplo' },
      },
    ]);
    harness.tx.charge.count.mockResolvedValue(1);
    harness.tx.charge.groupBy
      .mockResolvedValueOnce([{ status: 'EMITIDA', _sum: { totalAmount: 150 } }])
      .mockResolvedValueOnce([]);
    harness.tx.contractItem.groupBy.mockResolvedValue([
      { activationStatus: 'AGUARDANDO_PAGAMENTO', _count: { _all: 1 } },
    ]);
    harness.tx.closingReport.findMany.mockResolvedValue([]);
    harness.tx.operationalFeeEntry.findMany.mockResolvedValue([]);

    const result = await listFaturamentoPanel(suporteSession);

    expect(result.summary.totalBilled).toBe(150);
    expect(result.summary.waitingActivationCount).toBe(1);
    expect(result.hierarchy).toHaveLength(1);
    const firstGestor = result.hierarchy[0]!;
    expect(firstGestor.gestorName).toBe('Gestor Sul');
    const firstIntegrator = firstGestor.integrators[0]!;
    const firstConsumer = firstIntegrator.consumers[0]!;
    const firstCharge = firstConsumer.charges[0]!;
    expect(firstCharge.canConfirmPayment).toBe(true);
    expect(firstCharge.canSendBoleto).toBe(false);
    expect(firstCharge.activationStep).toBe('PAGO_INFORMADO');
  });

  it('rejeita filtro de integrador alheio à carteira do GESTOR', async () => {
    harness.tx.organization.findMany.mockResolvedValueOnce([{ id: 'int-permitido' }]);

    await expect(
      listFaturamentoPanel(gestorSession, { integratorId: 'int-alheio' }),
    ).rejects.toThrowError(/Integrador fora do escopo permitido/);
  });
});
