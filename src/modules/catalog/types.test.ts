import { describe, expect, it } from 'vitest';
import { createProductInputSchema } from './product-schemas';
import {
  createParticipationInputSchema,
  updateParticipationInputSchema,
} from './participation-schemas';
import { createProductLinkInputSchema } from './product-link-schemas';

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

const VALID_UUID_1 = '11111111-1111-4111-8111-111111111111';
const VALID_UUID_2 = '22222222-2222-4222-8222-222222222222';
const VALID_UUID_3 = '33333333-3333-4333-8333-333333333333';

describe('createProductLinkInputSchema', () => {
  it('aceita vínculo com valor de repasse de comodato em R$', () => {
    const parsed = createProductLinkInputSchema.safeParse({
      productId: VALID_UUID_1,
      companyId: VALID_UUID_2,
      repassAmount: '150,50',
      validFrom: '2026-06-01',
    });
    expect(parsed).toMatchObject({ success: true, data: { repassAmount: 150.5 } });
  });
});

describe('createParticipationInputSchema & updateParticipationInputSchema', () => {
  it('aceita repasse fixo em R$ com vírgula para ator participante', () => {
    const parsed = createParticipationInputSchema.safeParse({
      productId: VALID_UUID_1,
      actor: 'FORNECEDOR',
      role: 'Fornecedor Totem',
      shareAmount: '500,00',
      validFrom: '2026-06-01',
    });
    expect(parsed).toMatchObject({ success: true, data: { shareAmount: 500, actor: 'FORNECEDOR' } });
  });

  it('aceita atualização de repasse fixo em R$ no updateParticipationInputSchema', () => {
    const parsed = updateParticipationInputSchema.safeParse({
      participationId: VALID_UUID_3,
      shareAmount: '650,25',
    });
    expect(parsed).toMatchObject({ success: true, data: { shareAmount: 650.25 } });
  });
});
