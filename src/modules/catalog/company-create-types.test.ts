import { describe, expect, it } from 'vitest';
import { createCompanyInputSchema } from './company-schemas';

const VALID_UUID_1 = '11111111-1111-4111-8111-111111111111';
const VALID_CNPJ = '12.345.678/0001-95';

describe('createCompanyInputSchema (Interligação Bidirecional Fornecedor × Produto)', () => {
  it('aceita cadastro simples de Fornecedor sem vínculo de produto', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA Fornecedor Segurança Ltda.',
      document: VALID_CNPJ,
    });

    expect(parsed).toMatchObject({
      success: true,
      data: { name: 'KHROMA Fornecedor Segurança Ltda.' },
    });
    expect(parsed).not.toHaveProperty('data.productId');
    expect(parsed).not.toHaveProperty('data.repassAmount');
    expect(parsed).not.toHaveProperty('data.supplierShareAmount');
  });

  it('aceita cadastro com vínculo imediato de produto, repasse de comodato e licença', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA Fornecedor Totem Ltda.',
      document: VALID_CNPJ,
      productId: VALID_UUID_1,
      repassAmount: '1650,00',
      supplierShareAmount: '200,00',
      confirmReplacement: true,
    });

    expect(parsed).toMatchObject({
      success: true,
      data: {
        productId: VALID_UUID_1,
        repassAmount: 1650,
        supplierShareAmount: 200,
        confirmReplacement: true,
      },
    });
  });

  it('aceita repasse zero (0,00) como valor não-negativo válido', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA Fornecedor Serviços Ltda.',
      document: VALID_CNPJ,
      productId: VALID_UUID_1,
      repassAmount: '0,00',
      supplierShareAmount: '0',
    });

    expect(parsed).toMatchObject({
      success: true,
      data: { repassAmount: 0, supplierShareAmount: 0 },
    });
  });

  it('rejeita UUID de produto inválido', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA Fornecedor Inválida Ltda.',
      document: VALID_CNPJ,
      productId: 'invalid-uuid',
    });

    expect(parsed.success).toBe(false);
  });

  it('aceita cadastro com novo produto inline completo', () => {
    const parsed = createCompanyInputSchema.safeParse({
      name: 'KHROMA Fornecedor Solar Ltda.',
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
      supplierShareAmount: '300,00',
      gestorRepassAmount: '200,00',
      suporteRepassAmount: '100,00',
    });

    expect(parsed).toMatchObject({
      success: true,
      data: {
        createNewProduct: true,
        productCode: 'TOTEM-SOLAR',
        productName: 'Totem Solar Pro',
        priceAmount: 2500,
        repassAmount: 1800,
        supplierShareAmount: 300,
      },
    });
  });
});
