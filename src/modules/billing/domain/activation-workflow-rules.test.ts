import { describe, expect, it } from 'vitest';
import {
  canConfirmPayment,
  canReportPayment,
  canSendBoleto,
  resolveActivationStep,
  type ActivationChargeView,
} from './activation-workflow-rules';

const HOJE = new Date('2026-11-22T12:00:00.000Z');

function view(overrides: Partial<ActivationChargeView> = {}): ActivationChargeView {
  return {
    status: 'EMITIDA',
    boletoSentAt: null,
    integratorReportedPaidAt: null,
    confirmedBy: null,
    priorPaidChargesCount: 0,
    ...overrides,
  };
}

describe('activation-workflow-rules (fluxo manual da 1ª licença)', () => {
  it('etapa 1: cobrança inicial aberta sem boleto é SOLICITACAO', () => {
    expect(resolveActivationStep(view())).toBe('SOLICITACAO');
    expect(canSendBoleto(view())).toBe(true);
    expect(canReportPayment(view())).toBe(false);
    expect(canConfirmPayment(view())).toBe(false);
  });

  it('etapa 2: com boleto enviado deixa de aceitar reenvio e libera o relato', () => {
    const enviada = view({ boletoSentAt: HOJE });
    expect(resolveActivationStep(enviada)).toBe('BOLETO_ENVIADO');
    expect(canSendBoleto(enviada)).toBe(false);
    expect(canReportPayment(enviada)).toBe(true);
    expect(canConfirmPayment(enviada)).toBe(false);
  });

  it('etapa 3: pagamento informado permite confirmar e bloqueia novo relato', () => {
    const informada = view({ boletoSentAt: HOJE, integratorReportedPaidAt: HOJE });
    expect(resolveActivationStep(informada)).toBe('PAGO_INFORMADO');
    expect(canReportPayment(informada)).toBe(false);
    expect(canConfirmPayment(informada)).toBe(true);
  });

  it('etapa 4: cobrança quitada e confirmada resolve em ATIVO', () => {
    const ativa = view({
      status: 'PAGA',
      boletoSentAt: HOJE,
      integratorReportedPaidAt: HOJE,
      confirmedBy: 'SUPORTE_MANUAL',
    });
    expect(resolveActivationStep(ativa)).toBe('ATIVO');
    expect(canConfirmPayment(ativa)).toBe(false);
    expect(canSendBoleto(ativa)).toBe(false);
  });

  it('gateway quitou a 1ª licença sem ativar: segue em PAGO_INFORMADO', () => {
    const gateway = view({ status: 'PAGA', boletoSentAt: HOJE });
    expect(resolveActivationStep(gateway)).toBe('PAGO_INFORMADO');
    expect(canConfirmPayment(gateway)).toBe(true);
  });

  it('cobre o relato do integrador sem boleto enviado pelo SUPORTE', () => {
    expect(canReportPayment(view({ integratorReportedPaidAt: HOJE }))).toBe(false);
    expect(canConfirmPayment(view({ integratorReportedPaidAt: HOJE }))).toBe(false);
  });

  it('cobra a confirmação do SUPORTE quando a conta já tem quitação anterior', () => {
    const posterior = view({
      priorPaidChargesCount: 1,
      boletoSentAt: HOJE,
      integratorReportedPaidAt: HOJE,
    });
    expect(canSendBoleto(posterior)).toBe(false);
    expect(canReportPayment(posterior)).toBe(false);
    expect(canConfirmPayment(posterior)).toBe(false);
  });

  it('permite reconfirmar cobrança já paga quando restam itens aguardando localização', () => {
    const comPendencia = view({
      status: 'PAGA',
      boletoSentAt: HOJE,
      integratorReportedPaidAt: HOJE,
      confirmedBy: 'SUPORTE_MANUAL',
      pendingLocationItemsCount: 1,
    });
    expect(canConfirmPayment(comPendencia)).toBe(true);
  });

  it('cobrança cancelada ou estornada sai do fluxo', () => {
    expect(resolveActivationStep(view({ status: 'CANCELADA' }))).toBeNull();
    expect(resolveActivationStep(view({ status: 'ESTORNADA' }))).toBeNull();
    expect(canSendBoleto(view({ status: 'CANCELADA' }))).toBe(false);
    expect(canConfirmPayment(view({ status: 'CANCELADA' }))).toBe(false);
  });
});
