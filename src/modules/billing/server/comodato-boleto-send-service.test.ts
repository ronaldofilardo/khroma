import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { sendComodatoBoleto } from './comodato-boleto-send-service';

const INST_ID = '11111111-1111-4111-8111-111111111111';
const TOMORROW = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

const { mockTx } = vi.hoisted(() => ({
  mockTx: { comodatoInstallment: { findUnique: vi.fn(), update: vi.fn() } },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('./billing-comodato-notifications', () => ({ notifyComodatoBoletoSent: vi.fn() }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('sendComodatoBoleto', () => {
  it('bloqueia não-SUPORTE e rejeita payload/data passados', async () => {
    await expect(sendComodatoBoleto({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' }, {})).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(sendComodatoBoleto(SUPORTE, { installmentId: 'bad', dueDate: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(sendComodatoBoleto(SUPORTE, { installmentId: INST_ID, dueDate: '2020-01-01' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita parcela ausente, unificada, já enviada ou não-aberta', async () => {
    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce(null);
    await expect(sendComodatoBoleto(SUPORTE, { installmentId: INST_ID, dueDate: TOMORROW })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 1, status: 'EMITIDA', boletoSentAt: null,
      comodatoCharge: { activationChargeId: 'act-1' },
    });
    await expect(sendComodatoBoleto(SUPORTE, { installmentId: INST_ID, dueDate: TOMORROW })).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 2, status: 'EMITIDA', boletoSentAt: new Date(),
      comodatoCharge: { activationChargeId: null },
    });
    await expect(sendComodatoBoleto(SUPORTE, { installmentId: INST_ID, dueDate: TOMORROW })).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, installmentNumber: 2, status: 'PAGA', boletoSentAt: null,
      comodatoCharge: { activationChargeId: null },
    });
    await expect(sendComodatoBoleto(SUPORTE, { installmentId: INST_ID, dueDate: TOMORROW })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('envia boleto de parcela válida e grava auditoria', async () => {
    mockTx.comodatoInstallment.findUnique.mockResolvedValueOnce({
      id: INST_ID, comodatoChargeId: 'cmd-1', organizationId: 'int-1', installmentNumber: 2,
      status: 'EMITIDA', dueDate: new Date(), boletoSentAt: null, integratorReportedPaidAt: null,
      comodatoCharge: { activationChargeId: null },
    });
    mockTx.comodatoInstallment.update.mockResolvedValueOnce({ id: INST_ID });

    const res = await sendComodatoBoleto(SUPORTE, { installmentId: INST_ID, dueDate: TOMORROW, reference: 'BOL-1' });
    expect(res.installmentId).toBe(INST_ID);
    expect(res.boletoReference).toBe('BOL-1');
  });
});
