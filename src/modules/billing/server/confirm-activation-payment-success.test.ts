import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { confirmActivationPayment } from './confirm-activation-payment-service';
import type { Session } from '@/server/session';

const CHARGE_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const BOLETO_ENVIADO = new Date('2026-11-20T10:00:00.000Z');
const PAGO_INFORMADO = new Date('2026-11-21T10:00:00.000Z');

const suporteSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-sup-1',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  organizationId: 'org-sup-1',
  email: 'suporte@khroma.local',
  expiresAt: new Date(FROZEN_NOW.getTime() + 3600000),
};

function mockCharge(overrides: Record<string, unknown>): void {
  harness.tx.charge.findFirst.mockResolvedValue({
    id: CHARGE_ID,
    organizationId: 'org-int-1',
    consumerAccountId: 'acc-1',
    ...overrides,
  });
}

function mockActivationPath(): void {
  harness.tx.charge.count.mockResolvedValue(0);
  harness.tx.charge.update.mockResolvedValue({});
  harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'item-1' }]);
  harness.tx.contractItem.findMany.mockResolvedValue([
    { id: 'item-1', serialNumber: null, latitude: -23.55052, longitude: -46.63331 },
  ]);
  harness.tx.contractItem.update.mockResolvedValue({});
  harness.tx.accessBlock.findMany.mockResolvedValue([]);
  harness.tx.auditLog.create.mockResolvedValue({});
}

beforeEach(() => {
  harness.tx = harness.createTx();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('confirmActivationPayment (sucesso)', () => {
  it('confirma pagamento informado, quita e ativa os itens da conta', async () => {
    mockCharge({
      status: 'EMITIDA',
      boletoSentAt: BOLETO_ENVIADO,
      integratorReportedPaidAt: PAGO_INFORMADO,
      confirmedBy: null,
    });
    mockActivationPath();

    const result = await confirmActivationPayment(suporteSession, {
      chargeId: CHARGE_ID,
      reason: 'Boleto compensado com comprovante bancário',
    });

    expect(result.chargeId).toBe(CHARGE_ID);
    expect(result.activatedCount).toBe(1);
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-int-1' },
      data: {
        status: 'PAGA',
        paidAt: FROZEN_NOW,
        confirmedBy: 'SUPORTE_MANUAL',
        confirmationReason: 'Boleto compensado com comprovante bancário',
      },
    });
  });

  it('ativa cobrança já quitada pelo gateway que ficou sem confirmação (P2)', async () => {
    mockCharge({
      status: 'PAGA',
      boletoSentAt: BOLETO_ENVIADO,
      integratorReportedPaidAt: null,
      confirmedBy: null,
    });
    mockActivationPath();

    const result = await confirmActivationPayment(suporteSession, {
      chargeId: CHARGE_ID,
      reason: 'Pagamento confirmado após conciliação do gateway',
    });

    expect(result.activatedCount).toBe(1);
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-int-1' },
      data: {
        confirmedBy: 'SUPORTE_MANUAL',
        confirmationReason: 'Pagamento confirmado após conciliação do gateway',
      },
    });
  });
});
