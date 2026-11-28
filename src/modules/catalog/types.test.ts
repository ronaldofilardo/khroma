import { describe, expect, it } from 'vitest';
import {
  createCompanyInputSchema,
  createParticipationInputSchema,
  createProductInputSchema,
  createProductLinkInputSchema,
  updateCompanyInputSchema,
  updateParticipationInputSchema,
} from './types';

describe('createProductInputSchema', () => {
  it('aceita produto do tipo serviço padrão', () => {
    const parsed = createProductInputSchema.safeParse({
      code: 'MONITOR-24H',
      name: 'Monitoramento 24h',
      description: 'Serviço de imagens',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.code).toBe('MONITOR-24H');
      expect(parsed.data.isHardware).toBeUndefined();
      expect(parsed.data.hasComodato).toBeUndefined();
    }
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
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.isHardware).toBe(true);
      expect(parsed.data.hasComodato).toBe(true);
      expect(parsed.data.comodatoMonths).toBe(12);
    }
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
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.repassAmount).toBe(150.5);
    }
  });
});

describe('createParticipationInputSchema & updateParticipationInputSchema', () => {
  it('aceita repasse fixo em R$ com vírgula para ator participante', () => {
    const parsed = createParticipationInputSchema.safeParse({
      productId: VALID_UUID_1,
      actor: 'SPE',
      role: 'Fornecedor Totem',
      shareAmount: '500,00',
      validFrom: '2026-06-01',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.shareAmount).toBe(500);
      expect(parsed.data.actor).toBe('SPE');
    }
  });

  it('aceita atualização de repasse fixo em R$ no updateParticipationInputSchema', () => {
    const parsed = updateParticipationInputSchema.safeParse({
      participationId: VALID_UUID_3,
      shareAmount: '650,25',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.shareAmount).toBe(650.25);
    }
  });
});

describe('createCompanyInputSchema (Interligação Bidirecional SPE × Produto)', () => {
  const VALID_CNPJ = '12.345.678/0001-95';

  it('aceita cadastro simples de SPE sem vínculo de produto', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA SPE Segurança Ltda.',
      document: VALID_CNPJ,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe('KHROMA SPE Segurança Ltda.');
      expect(parsed.data.productId).toBeUndefined();
      expect(parsed.data.repassAmount).toBeUndefined();
      expect(parsed.data.speShareAmount).toBeUndefined();
    }
  });

  it('aceita cadastro com vínculo imediato de produto, repasse de comodato e licença', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA SPE Totem Ltda.',
      document: VALID_CNPJ,
      productId: VALID_UUID_1,
      repassAmount: '1650,00',
      speShareAmount: '200,00',
      confirmReplacement: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.productId).toBe(VALID_UUID_1);
      expect(parsed.data.repassAmount).toBe(1650);
      expect(parsed.data.speShareAmount).toBe(200);
      expect(parsed.data.confirmReplacement).toBe(true);
    }
  });

  it('aceita repasse zero (0,00) como valor não-negativo válido', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA SPE Serviços Ltda.',
      document: VALID_CNPJ,
      productId: VALID_UUID_1,
      repassAmount: '0,00',
      speShareAmount: '0',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.repassAmount).toBe(0);
      expect(parsed.data.speShareAmount).toBe(0);
    }
  });

  it('rejeita UUID de produto inválido', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA SPE Inválida Ltda.',
      document: VALID_CNPJ,
      productId: 'invalid-uuid',
    });
    expect(parsed.success).toBe(false);
  });

  it('aceita cadastro com novo produto inline completo', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA SPE Solar Ltda.',
      document: VALID_CNPJ,
      createNewProduct: true,
      productCode: 'TOTEM-SOLAR',
      productName: 'Totem Solar Pro',
      productDescription: 'Totem autônomo com painel fotovoltaico',
      isHardware: true,
      hasComodato: true,
      comodatoMonths: 24,
      priceAmount: '2500,00',
      repassAmount: '1800,00',
      speShareAmount: '300,00',
      gestorRepassAmount: '200,00',
      suporteRepassAmount: '100,00',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.createNewProduct).toBe(true);
      expect(parsed.data.productCode).toBe('TOTEM-SOLAR');
      expect(parsed.data.productName).toBe('Totem Solar Pro');
      expect(parsed.data.priceAmount).toBe(2500);
      expect(parsed.data.repassAmount).toBe(1800);
      expect(parsed.data.speShareAmount).toBe(300);
    }
  });
});

describe('updateCompanyInputSchema', () => {
  it('valida atualização de razão social e status da SPE', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: VALID_UUID_2,
      name: 'KHROMA SPE Atualizada Ltda.',
      active: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe('KHROMA SPE Atualizada Ltda.');
      expect(parsed.data.active).toBe(true);
    }
  });

  it('valida atualização com desvinculação de produto', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: VALID_UUID_2,
      name: 'KHROMA SPE Atualizada Ltda.',
      unlinkProductId: VALID_UUID_1,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.unlinkProductId).toBe(VALID_UUID_1);
    }
  });

  it('valida atualização com vinculação de novo produto inline', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: VALID_UUID_2,
      name: 'KHROMA SPE Atualizada Ltda.',
      createNewProduct: true,
      productCode: 'TOTEM-NOVO',
      productName: 'Totem Novo Gerado',
      repassAmount: '1200,00',
      speShareAmount: '150,00',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.createNewProduct).toBe(true);
      expect(parsed.data.productCode).toBe('TOTEM-NOVO');
      expect(parsed.data.repassAmount).toBe(1200);
      expect(parsed.data.speShareAmount).toBe(150);
    }
  });

  it('rejeita companyId inválido', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: 'not-a-uuid',
      name: 'Nome',
    });
    expect(parsed.success).toBe(false);
  });
});
