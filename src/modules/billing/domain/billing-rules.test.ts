import { describe, expect, it } from 'vitest';
import {
  OPERATIONAL_FEE_AMOUNT,
  canCancelCharge,
  getChargePaymentOutcome,
  getOperationalFee,
  getPeriodDueDate,
  getReportPaymentOutcome,
  scaleAmounts,
  sumAmounts,
} from './billing-rules';

describe('getPeriodDueDate (vencimento escolhido, clamp de mês)', () => {
  it('usa o dia escolhido quando existe no mês', () => {
    expect(getPeriodDueDate('2026-12', 25).toISOString()).toBe('2026-12-25T00:00:00.000Z');
  });

  it('faz clamp para o último dia em meses menores', () => {
    expect(getPeriodDueDate('2027-02', 31).toISOString()).toBe('2027-02-28T00:00:00.000Z');
    expect(getPeriodDueDate('2028-02', 31).toISOString()).toBe('2028-02-29T00:00:00.000Z');
    expect(getPeriodDueDate('2026-04', 31).toISOString()).toBe('2026-04-30T00:00:00.000Z');
  });
});

describe('taxa operacional R$ 2,00 (Sprint E)', () => {
  it('canal Asaas cobra a taxa; canal próprio é taxa zero', () => {
    expect(getOperationalFee('ASAAS')).toBe(OPERATIONAL_FEE_AMOUNT);
    expect(getOperationalFee('OWN')).toBe(0);
  });
});

describe('scaleAmounts / sumAmounts (pró-rata com soma exata)', () => {
  it('escala preservando a soma do total alvo', () => {
    const scaled = scaleAmounts([99.9, 45.55], 5 / 30);
    expect(sumAmounts(scaled)).toBe(24.24); // (99,90 + 45,55) × 5/30 = 24,2416… → 24,24
  });

  it('fator 1 devolve os preços originais', () => {
    expect(scaleAmounts([99.9, 45.55], 1)).toEqual([99.9, 45.55]);
  });

  it('lista vazia continua vazia', () => {
    expect(scaleAmounts([], 0.5)).toEqual([]);
  });
});

describe('transições de cobrança e relatório', () => {
  it('pagamento processa cobrança em aberto e ignora repetido/cancelado', () => {
    expect(getChargePaymentOutcome('EMITIDA')).toBe('PROCESS');
    expect(getChargePaymentOutcome('VENCIDA')).toBe('PROCESS');
    expect(getChargePaymentOutcome('PAGA')).toBe('IGNORED');
    expect(getChargePaymentOutcome('CANCELADA')).toBe('IGNORED');
    expect(getChargePaymentOutcome('ESTORNADA')).toBe('IGNORED');
  });

  it('cancelamento só antes do pagamento', () => {
    expect(canCancelCharge('EMITIDA')).toBe(true);
    expect(canCancelCharge('VENCIDA')).toBe(true);
    expect(canCancelCharge('PAGA')).toBe(false);
    expect(canCancelCharge('CANCELADA')).toBe(false);
  });

  it('quitacão do relatório processa em aberto e ignora repetida', () => {
    expect(getReportPaymentOutcome('AGUARDANDO_PAGAMENTO')).toBe('PROCESS');
    expect(getReportPaymentOutcome('VENCIDO')).toBe('PROCESS');
    expect(getReportPaymentOutcome('QUITADO')).toBe('IGNORED');
    expect(getReportPaymentOutcome('GERADO')).toBe('IGNORED');
  });
});
