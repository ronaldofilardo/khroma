import { describe, expect, it } from 'vitest';
import { updateCompanyInputSchema } from './company-schemas';

const VALID_UUID_1 = '11111111-1111-4111-8111-111111111111';
const VALID_UUID_2 = '22222222-2222-4222-8222-222222222222';

describe('updateCompanyInputSchema', () => {
  it('valida atualização de razão social e status do Fornecedor', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: VALID_UUID_2,
      name: 'KHROMA Fornecedor Atualizada Ltda.',
      active: true,
    });

    expect(parsed).toMatchObject({
      success: true,
      data: { name: 'KHROMA Fornecedor Atualizada Ltda.', active: true },
    });
  });

  it('valida atualização com desvinculação de produto', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: VALID_UUID_2,
      name: 'KHROMA Fornecedor Atualizada Ltda.',
      unlinkProductId: VALID_UUID_1,
    });

    expect(parsed).toMatchObject({
      success: true,
      data: { unlinkProductId: VALID_UUID_1 },
    });
  });

  it('valida atualização com vinculação de novo produto inline', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: VALID_UUID_2,
      name: 'KHROMA Fornecedor Atualizada Ltda.',
      createNewProduct: true,
      productCode: 'TOTEM-NOVO',
      productName: 'Totem Novo Gerado',
      repassAmount: '1200,00',
      supplierShareAmount: '150,00',
    });

    expect(parsed).toMatchObject({
      success: true,
      data: {
        createNewProduct: true,
        productCode: 'TOTEM-NOVO',
        repassAmount: 1200,
        supplierShareAmount: 150,
      },
    });
  });

  it('rejeita companyId inválido', () => {
    const parsed = updateCompanyInputSchema.safeParse({
      companyId: 'not-a-uuid',
      name: 'Nome',
    });

    expect(parsed.success).toBe(false);
  });
});
