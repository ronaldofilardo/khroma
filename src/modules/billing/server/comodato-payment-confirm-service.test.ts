import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { confirmComodatoPayment } from './comodato-payment-confirm-service';

const INST_ID = '11111111-1111-4111-8111-111111111111';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    $queryRaw: vi.fn().mockResolvedValue([]),
    comodatoInstallment: { findUnique: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    comodatoCharge: { update: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('./comodato-inventory-sync', () => ({ syncComodatoElapsedOnInventory: vi.fn() }));
vi.mock('./comodato-hardware-activation-service', () => ({ activateStandaloneComodatoHardware: vi.fn() }));
vi.mock('@/modules/equipment/server/xeqmate-signal-emitter', () => ({ emitXeqmateSignalsForItems: vi.fn() }));
vi.mock('./billing-comodato-notifications', () => ({ notifyComodatoPaymentConfirmed: vi.fn() }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

const VALID_INPUT = { installmentId: INST_ID, reason: 'Comprovante conferido.' };

describe('confirmComodatoPayment', () => {
  it('bloqueia não-SUPORTE e rejeita payload inválido', async () => {
    await expect(confirmComodatoPayment({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' }, VALID_INPUT)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(confirmComodatoPayment(SUPORTE, { installmentId: 'bad', reason: 'no' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita parcela ausente ou 1ª parcela unificada com ativação', async () => {
    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce(null);
    await expect(confirmComodatoPayment(SUPORTE, VALID_INPUT)).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 1, status: 'EM_ABERTO', boletoSentAt: new Date(), integratorReportedPaidAt: new Date(),
      comodatoCharge: { activationChargeId: 'act-1', installments: [] },
    });
    await expect(confirmComodatoPayment(SUPORTE, VALID_INPUT)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it.each([
    ['já paga', { status: 'PAGA', boletoSentAt: new Date(), integratorReportedPaidAt: new Date() }],
    ['sem boleto', { status: 'EM_ABERTO', boletoSentAt: null, integratorReportedPaidAt: null }],
    ['sem relato', { status: 'EM_ABERTO', boletoSentAt: new Date(), integratorReportedPaidAt: null }],
  ])('recusa parcela %s', async (_label, state) => {
    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 2, ...state,
      comodatoCharge: { activationChargeId: null, installments: [] },
    });
    await expect(confirmComodatoPayment(SUPORTE, VALID_INPUT)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('confirma 1ª parcela avulsa com ativação e emissão de sinal', async () => {
    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, comodatoChargeId: 'cmd-1', organizationId: 'int-1', installmentNumber: 1,
      status: 'EMITIDA', boletoSentAt: new Date(), integratorReportedPaidAt: new Date(),
      comodatoCharge: { activationChargeId: null, contractItemId: 'ci-1', installments: [{ id: INST_ID, status: 'EMITIDA' }] },
    });
    const result = await confirmComodatoPayment(SUPORTE, VALID_INPUT);
    expect(result).toEqual({ installmentId: INST_ID, comodatoChargeId: 'cmd-1', headerStatus: 'PAGA' });
  });
});
