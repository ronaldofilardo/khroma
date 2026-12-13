import { describe, expect, it } from 'vitest';
import { settlementDaySchema } from './settlement-day-schema';

describe('settlementDaySchema (F36.3)', () => {
  it('aceita dia de 1 a 31', () => {
    expect(settlementDaySchema.parse(1)).toBe(1);
    expect(settlementDaySchema.parse(31)).toBe(31);
  });

  it('recusa dia zero', () => {
    expect(settlementDaySchema.safeParse(0).success).toBe(false);
  });

  it('recusa dia acima de 31', () => {
    expect(settlementDaySchema.safeParse(32).success).toBe(false);
  });

  it('converte texto vindo do formulário', () => {
    expect(settlementDaySchema.parse('15')).toBe(15);
  });
});
