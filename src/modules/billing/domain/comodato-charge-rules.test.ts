import { describe, expect, it } from 'vitest';
import {
  buildComodatoInstallments,
  validateComodatoEmissionInput,
} from './comodato-charge-rules';

describe('comodato-charge-rules', () => {
  it('bloqueia emissão de comodato contra organização distribuidora (trava M5)', () => {
    const result = validateComodatoEmissionInput({
      isHardware: true,
      equipmentPrice: 1200,
      comodatoMonths: 12,
      quantity: 1,
      payerIsDistributor: true,
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('integradoras');
  });

  it('rejeita produto sem preço cheio ou sem prazo de comodato', () => {
    expect(
      validateComodatoEmissionInput({
        isHardware: true,
        equipmentPrice: 0,
        comodatoMonths: 12,
        quantity: 1,
        payerIsDistributor: false,
      }).valid,
    ).toBe(false);
    expect(
      validateComodatoEmissionInput({
        isHardware: true,
        equipmentPrice: 1000,
        comodatoMonths: null,
        quantity: 1,
        payerIsDistributor: false,
      }).valid,
    ).toBe(false);
  });

  it('divide o valor cheio em N parcelas mensais ajustando centavos na 1ª parcela', () => {
    const baseDate = new Date('2026-12-01T00:00:00.000Z');
    const installments = buildComodatoInstallments(100, 3, baseDate);

    expect(installments).toHaveLength(3);
    expect(installments[0]).toMatchObject({
      amount: 33.34,
      dueDate: new Date('2026-12-04T00:00:00.000Z'),
    });
    expect(installments[1]).toMatchObject({
      amount: 33.33,
      dueDate: new Date('2027-01-04T00:00:00.000Z'),
    });
    expect(installments[2]).toMatchObject({ amount: 33.33 });
  });
});
