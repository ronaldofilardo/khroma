import { describe, expect, it } from 'vitest';
import { createProductInputSchema } from './product-schemas';

describe('createProductInputSchema', () => {
  it('aceita produto do tipo serviço padrão', () => {
    const parsed = createProductInputSchema.safeParse({
      code: 'MONITOR-24H',
      name: 'Monitoramento 24h',
      description: 'Serviço de imagens',
    });
    expect(parsed).toMatchObject({
      success: true,
      data: { code: 'MONITOR-24H' },
    });
    expect(parsed).not.toHaveProperty('data.isHardware');
    expect(parsed).not.toHaveProperty('data.hasComodato');
  });

  it('aceita produto do tipo Hardware Khroma com comodato', () => {
    const parsed = createProductInputSchema.safeParse({
      code: 'TOTEM-KHR-01',
      name: 'Totem Khroma Pro',
      description: 'Totem físico para portaria',
      isHardware: true,
      hasComodato: true,
      comodatoMonths: 12,
    });
    expect(parsed).toMatchObject({
      success: true,
      data: { isHardware: true, hasComodato: true, comodatoMonths: 12 },
    });
  });
  it('recusa código inválido com espaços', () => {
    const parsed = createProductInputSchema.safeParse({
      code: 'TOTEM PRO',
      name: 'Totem',
    });
    expect(parsed.success).toBe(false);
  });
});
