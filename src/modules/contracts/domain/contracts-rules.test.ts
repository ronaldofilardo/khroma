import { describe, expect, it } from 'vitest';
import {
  getAccountKindLabel,
  getContractedMonthlyTotal,
  getDueDayValidationError,
  getEnabledItemsWithoutPrice,
  getEnableValidationError,
  getMonthlyBillingTotal,
} from './contracts-rules';

describe('getDueDayValidationError (D-25: livre escolha, 1..31)', () => {
  it('aceita qualquer dia inteiro de 1 a 31', () => {
    expect(getDueDayValidationError(1)).toBeNull();
    expect(getDueDayValidationError(15)).toBeNull();
    expect(getDueDayValidationError(31)).toBeNull();
  });

  it('recusa valores fora de 1..31 ou fracionários', () => {
    expect(getDueDayValidationError(0)).toContain('entre 1 e 31');
    expect(getDueDayValidationError(32)).toContain('entre 1 e 31');
    expect(getDueDayValidationError(-1)).toContain('entre 1 e 31');
    expect(getDueDayValidationError(1.5)).toContain('inteiro');
  });
});
describe('getEnableValidationError (liga/desliga + preço vigente)', () => {
  it('liga quando há preço vigente e o item está desligado', () => {
    expect(
      getEnableValidationError({
        currentStatus: 'DESLIGADO',
        desiredStatus: 'LIGADO',
        hasCurrentPrice: true,
      }),
    ).toBeNull();
  });

  it('desliga quando o item está ligado (sem exigência de preço)', () => {
    expect(
      getEnableValidationError({
        currentStatus: 'LIGADO',
        desiredStatus: 'DESLIGADO',
        hasCurrentPrice: false,
      }),
    ).toBeNull();
  });

  it('recusa ligar sem preço vigente (Sprint D: licença sem preço é recusada)', () => {
    const error = getEnableValidationError({
      currentStatus: 'DESLIGADO',
      desiredStatus: 'LIGADO',
      hasCurrentPrice: false,
    });
    expect(error).toContain('preço vigente');
  });

  it('conflito quando o item já está no estado desejado', () => {
    expect(
      getEnableValidationError({
        currentStatus: 'LIGADO',
        desiredStatus: 'LIGADO',
        hasCurrentPrice: true,
      }),
    ).toContain('já está licenciado');
    expect(
      getEnableValidationError({
        currentStatus: 'DESLIGADO',
        desiredStatus: 'DESLIGADO',
        hasCurrentPrice: true,
      }),
    ).toContain('já está desligado');
  });
});

describe('getMonthlyBillingTotal / getEnabledItemsWithoutPrice', () => {
  it('soma somente itens LIGADOS com preço vigente', () => {
    const total = getMonthlyBillingTotal([
      { status: 'LIGADO', currentPrice: 99.9 },
      { status: 'LIGADO', currentPrice: 45.5 },
      { status: 'DESLIGADO', currentPrice: 200 },
      { status: 'LIGADO', currentPrice: null },
    ]);
    expect(total).toBe(145.4);
  });

  it('calcula o valor a ser pago mensalmente total (todos os itens contratados com preço)', () => {
    const total = getContractedMonthlyTotal([
      { status: 'LIGADO', currentPrice: 99.9 },
      { status: 'LIGADO', currentPrice: 45.5 },
      { status: 'DESLIGADO', currentPrice: 200 },
      { status: 'LIGADO', currentPrice: null },
    ]);
    expect(total).toBe(345.4);
  });

  it('total zero quando nada está ligado', () => {
    expect(
      getMonthlyBillingTotal([
        { status: 'DESLIGADO', currentPrice: 99.9 },
        { status: 'DESLIGADO', currentPrice: null },
      ]),
    ).toBe(0);
  });

  it('conta itens ligados sem preço vigente para sinalização', () => {
    expect(
      getEnabledItemsWithoutPrice([
        { status: 'LIGADO', currentPrice: null },
        { status: 'LIGADO', currentPrice: 10 },
        { status: 'DESLIGADO', currentPrice: null },
      ]),
    ).toBe(1);
  });
});

describe('getAccountKindLabel', () => {
  it('traduz os tipos de conta para pt-BR', () => {
    expect(getAccountKindLabel('CONDOMINIO')).toBe('Condomínio');
    expect(getAccountKindLabel('INDUSTRIA')).toBe('Indústria');
    expect(getAccountKindLabel('RESIDENCIA')).toBe('Residência');
    expect(getAccountKindLabel('DESCONHECIDO')).toBe('DESCONHECIDO');
  });
});
