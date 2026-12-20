import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

const txMock = {
  $executeRaw: vi.fn(),
  charge: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (_session: Session, _perm: string, fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
  ),
}));

import { applyPayment } from '@/modules/billing/server/asaas-payment-application-service';
import { applyPaymentDeletion } from '@/modules/billing/server/asaas-refund-application-service';
import { cancelCharge } from '@/modules/billing/server/consumer-charge-lifecycle-service';
import { sendActivationBoleto } from '@/modules/billing/server/send-activation-boleto-service';
import { reportActivationPayment } from '@/modules/billing/server/report-activation-payment-service';
import { confirmActivationPayment } from '@/modules/billing/server/confirm-activation-payment-service';

const CHARGE_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const ACC_ID = '33333333-3333-4333-8333-333333333333';

const integratorSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-1',
  organizationId: ORG_ID,
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  email: 'int@khroma.test',
  expiresAt: new Date(Date.now() + 60_000),
};

const supportSession: Session = {
  ...integratorSession,
  role: 'SUPORTE',
  scope: 'SUPORTE',
  email: 'sup@khroma.test',
};

const integratorAsaasCharge = {
  id: CHARGE_ID,
  organizationId: ORG_ID,
  consumerAccountId: ACC_ID,
  channel: 'INTEGRADOR_ASAAS',
  status: 'EMITIDA',
  split: 'UNICO',
  period: '2026-12',
  dueDate: new Date('2026-12-25T23:59:59Z'),
  boletoSentAt: null,
  integratorReportedPaidAt: null,
  confirmedBy: null,
  items: [],
  feeEntries: [],
};

describe('Fatia 1 — isolamento de INTEGRADOR_ASAAS nos fluxos legados', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.charge.findUnique.mockResolvedValue(integratorAsaasCharge);
    txMock.charge.findFirst.mockResolvedValue(integratorAsaasCharge);
  });

  it('webhook global de pagamento ignora INTEGRADOR_ASAAS', async () => {
    const outcome = await applyPayment(txMock as unknown as TenantTransaction, 'pay_123', 100);
    expect(outcome).toBe('IGNORED');
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });

  it('webhook global de estorno ignora INTEGRADOR_ASAAS', async () => {
    txMock.charge.findUnique.mockResolvedValue({ ...integratorAsaasCharge, status: 'PAGA' });
    const outcome = await applyPaymentDeletion(txMock as unknown as TenantTransaction, 'pay_123');
    expect(outcome).toBe('IGNORED');
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });

  it('cancelCharge recusa parcela INTEGRADOR_ASAAS', async () => {
    await expect(cancelCharge(integratorSession, { chargeId: CHARGE_ID })).rejects.toThrow(ValidationError);
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });

  it('sendActivationBoleto recusa parcela INTEGRADOR_ASAAS', async () => {
    await expect(
      sendActivationBoleto(supportSession, { chargeId: CHARGE_ID, dueDate: '2099-12-31' }),
    ).rejects.toThrow(ValidationError);
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });

  it('reportActivationPayment recusa parcela INTEGRADOR_ASAAS', async () => {
    await expect(
      reportActivationPayment(integratorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrow(ValidationError);
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });

  it('confirmActivationPayment recusa parcela INTEGRADOR_ASAAS', async () => {
    await expect(
      confirmActivationPayment(supportSession, { chargeId: CHARGE_ID, reason: 'teste' }),
    ).rejects.toThrow(ValidationError);
    expect(txMock.charge.update).not.toHaveBeenCalled();
  });
});
