import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { reportComodatoPayment } from './comodato-payment-report-service';

const INST_ID = '11111111-1111-4111-8111-111111111111';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    comodatoInstallment: { findFirst: vi.fn(), update: vi.fn() },
    organization: { findUnique: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('./billing-comodato-notifications', () => ({ notifyComodatoPaymentReported: vi.fn() }));

const INTEGRADOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

describe('reportComodatoPayment', () => {
  it('bloqueia não-INTEGRADOR e payload inválido', async () => {
    await expect(reportComodatoPayment({ ...INTEGRADOR, role: 'FUNCIONARIO' }, { installmentId: INST_ID })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(reportComodatoPayment(INTEGRADOR, { installmentId: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita parcela ausente ou unificada com ativação', async () => {
    mockTx.comodatoInstallment.findFirst.mockResolvedValueOnce(null);
    await expect(reportComodatoPayment(INTEGRADOR, { installmentId: INST_ID })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.comodatoInstallment.findFirst.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 1, status: 'EMITIDA', boletoSentAt: new Date(), integratorReportedPaidAt: null,
      comodatoCharge: { activationChargeId: 'act-1', product: { code: 'CAM', name: 'Cam' } },
    });
    await expect(reportComodatoPayment(INTEGRADOR, { installmentId: INST_ID })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it.each([
    ['já paga', { status: 'PAGA', boletoSentAt: new Date(), integratorReportedPaidAt: null }],
    ['sem boleto', { status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null }],
    ['já relatada', { status: 'EMITIDA', boletoSentAt: new Date(), integratorReportedPaidAt: new Date() }],
  ])('recusa parcela %s', async (_label, state) => {
    mockTx.comodatoInstallment.findFirst.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 2, totalInstallments: 6, ...state,
      comodatoCharge: { activationChargeId: null, product: null },
    });
    await expect(reportComodatoPayment(INTEGRADOR, { installmentId: INST_ID })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('registra relato válido e notifica', async () => {
    mockTx.comodatoInstallment.findFirst.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 2, totalInstallments: 6, status: 'EMITIDA',
      boletoSentAt: new Date(), integratorReportedPaidAt: null,
      comodatoCharge: { activationChargeId: null, product: { code: 'CAM', name: 'Câmera' } },
    });
    mockTx.comodatoInstallment.update.mockResolvedValueOnce({ id: INST_ID, status: 'EMITIDA' });
    mockTx.organization.findUnique.mockResolvedValueOnce({ name: 'Int 1' });

    const res = await reportComodatoPayment(INTEGRADOR, { installmentId: INST_ID });
    expect(res.installmentId).toBe(INST_ID);
  });
});
