import { describe, expect, it } from 'vitest';
import { ValidationError } from '@/server/errors';
import { assertHardwareComodatoPricing, contractTermMonthsSchema } from './product-commercial-schema';

describe('product-commercial-schema', () => {
  it('faz preprocess e validação de contractTermMonthsSchema', () => {
    expect(contractTermMonthsSchema.parse('')).toBeUndefined();
    expect(contractTermMonthsSchema.parse(null)).toBeUndefined();
    expect(contractTermMonthsSchema.parse(undefined)).toBeUndefined();
    expect(contractTermMonthsSchema.parse('36')).toBe(36);
    expect(contractTermMonthsSchema.safeParse(12).success).toBe(false);
  });

  it('valida preço cheio e meses de comodato apenas quando hardware tem preço informado', () => {
    expect(() => assertHardwareComodatoPricing({ isHardware: false, equipmentPrice: 0 })).not.toThrow();
    expect(() => assertHardwareComodatoPricing({ isHardware: true, equipmentPrice: null })).not.toThrow();
    expect(() => assertHardwareComodatoPricing({ isHardware: true, equipmentPrice: 500, comodatoMonths: 24 })).not.toThrow();
    expect(() => assertHardwareComodatoPricing({ isHardware: true, equipmentPrice: 0, comodatoMonths: 24 })).toThrow(ValidationError);
    expect(() => assertHardwareComodatoPricing({ isHardware: true, equipmentPrice: 500, comodatoMonths: 0 })).toThrow(ValidationError);
  });
});
