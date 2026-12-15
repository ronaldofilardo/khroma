import { describe, expect, it } from 'vitest';
import {
  canActorSendComodatoBoleto,
  canConfirmComodatoPayment,
  canReportComodatoPayment,
  canSendComodatoBoleto,
  resolveComodatoInstallmentStep,
} from './comodato-manual-workflow-rules';

const NOW = new Date('2026-04-10T12:00:00Z');

describe('comodato-manual-workflow-rules', () => {
  it('resolve etapas da 1ª parcela do comodato', () => {
    expect(resolveComodatoInstallmentStep({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null })).toBe('SOLICITACAO');
    expect(resolveComodatoInstallmentStep({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: NOW, integratorReportedPaidAt: null })).toBe('BOLETO_ENVIADO');
    expect(resolveComodatoInstallmentStep({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: NOW, integratorReportedPaidAt: NOW })).toBe('PAGO_INFORMADO');
    expect(resolveComodatoInstallmentStep({ installmentNumber: 1, status: 'PAGA', boletoSentAt: NOW, integratorReportedPaidAt: NOW })).toBe('PAGA');
    expect(resolveComodatoInstallmentStep({ installmentNumber: 1, status: 'CANCELADA', boletoSentAt: null, integratorReportedPaidAt: null })).toBeNull();
  });

  it('valida transições permitidas para parcelas 1..N em aberto', () => {
    expect(canSendComodatoBoleto({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null })).toBe(true);
    expect(canSendComodatoBoleto({ installmentNumber: 2, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null })).toBe(true);
    expect(canSendComodatoBoleto({ installmentNumber: 2, status: 'PAGA', boletoSentAt: null, integratorReportedPaidAt: null })).toBe(false);
    expect(canReportComodatoPayment({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: NOW, integratorReportedPaidAt: null })).toBe(true);
    expect(canReportComodatoPayment({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null })).toBe(false);
    expect(canConfirmComodatoPayment({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: NOW, integratorReportedPaidAt: NOW })).toBe(true);
    expect(canConfirmComodatoPayment({ installmentNumber: 1, status: 'EMITIDA', boletoSentAt: NOW, integratorReportedPaidAt: null })).toBe(false);
  });

  it('autoriza envio de boleto exclusivamente pelo SUPORTE', () => {
    expect(canActorSendComodatoBoleto({ actorScope: 'SUPORTE' })).toBe(true);
    expect(canActorSendComodatoBoleto({ actorScope: 'GESTOR' })).toBe(false);
    expect(canActorSendComodatoBoleto({ actorScope: 'INTEGRADOR' })).toBe(false);
  });
});
