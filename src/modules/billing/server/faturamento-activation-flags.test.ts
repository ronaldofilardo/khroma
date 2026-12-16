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

function mockSuporteScope(): void {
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
}

function mockActivationCharge(overrides: Record<string, unknown>): void {
  harness.tx.charge.findMany.mockResolvedValue([
    {
      id: 'charge-ativação',
      organizationId: 'int-1',
      consumerAccountId: 'acc-1',
      period: '2026-11',
      dueDate: FROZEN_NOW,
      totalAmount: 150,
      channel: 'OWN',
      status: 'EMITIDA',
      paidAt: null,
      confirmedBy: null,
      confirmationReason: null,
      consumerAccount: { id: 'acc-1', name: 'Consumidor Exemplo' },
      ...overrides,
    },
  ]);
  harness.tx.charge.count.mockResolvedValue(1);
  harness.tx.charge.groupBy.mockResolvedValue([]);
  harness.tx.contractItem.groupBy.mockResolvedValue([]);
  harness.tx.closingReport.findMany.mockResolvedValue([]);
  harness.tx.operationalFeeEntry.findMany.mockResolvedValue([]);
}

function firstCharge(result: Awaited<ReturnType<typeof listFaturamentoPanel>>) {
  return result.hierarchy[0]!.integrators[0]!.consumers[0]!.charges[0]!;
}

beforeEach(() => {
  harness.tx = harness.createTx();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('listFaturamentoPanel (flags do fluxo manual da 1ª licença)', () => {
  it('marca a 1ª licença como solicitação e libera o envio de boleto', async () => {
    mockSuporteScope();
    mockActivationCharge({ boletoSentAt: null, integratorReportedPaidAt: null });
    harness.tx.charge.groupBy.mockResolvedValue([]);

    const charge = firstCharge(await listFaturamentoPanel(suporteSession));

    expect(charge.activationStep).toBe('SOLICITACAO');
    expect(charge.canSendBoleto).toBe(true);
    expect(charge.canConfirmPayment).toBe(false);
  });

  it('libera a confirmação quando o pagamento foi informado pelo integrador', async () => {
    mockSuporteScope();
    mockActivationCharge({
      boletoSentAt: new Date('2026-11-20T10:00:00.000Z'),
      integratorReportedPaidAt: new Date('2026-11-21T10:00:00.000Z'),
    });
    harness.tx.charge.groupBy.mockResolvedValue([]);

    const charge = firstCharge(await listFaturamentoPanel(suporteSession));

    expect(charge.activationStep).toBe('PAGO_INFORMADO');
    expect(charge.canSendBoleto).toBe(false);
    expect(charge.canConfirmPayment).toBe(true);
  });

  it('esconde ações da 1ª licença quando a conta já teve quitação (P3)', async () => {
    mockSuporteScope();
    mockActivationCharge({
      boletoSentAt: new Date('2026-11-20T10:00:00.000Z'),
      integratorReportedPaidAt: new Date('2026-11-21T10:00:00.000Z'),
    });
    harness.tx.charge.groupBy
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ consumerAccountId: 'acc-1', _count: { _all: 1 } }]);

    const charge = firstCharge(await listFaturamentoPanel(suporteSession));

    expect(charge.activationStep).toBeNull();
    expect(charge.canSendBoleto).toBe(false);
    expect(charge.canConfirmPayment).toBe(false);
  });
});
