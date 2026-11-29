import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, productRecord, buildSession } from './catalog-test-data';
import { createProduct } from './product-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createProduct (Produtos)', () => {
  it('cria produto com código em maiúsculas e audita', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue({ ...productRecord, code: 'SOFT-1' });

    const result = await createProduct(buildSession(), { code: 'soft-1', name: 'Software Alpha' });

    expect(result.code).toBe('SOFT-1');
    expect(harness.tx.product.create).toHaveBeenCalledWith({
      data: {
        code: 'SOFT-1',
        name: 'Software Alpha',
        description: null,
        isHardware: false,
        hasComodato: false,
        comodatoMonths: null,
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'CREATE_PRODUCT',
        entityType: 'Product',
        entityId: PRODUCT_ID,
        actorId: 'actor-1',
        organizationId: 'org-1',
        after: expect.objectContaining({ code: 'SOFT-1', active: true }),
      }),
    });
  });

  it('recusa código já cadastrado', async () => {
    harness.tx.product.findUnique.mockResolvedValue({ id: PRODUCT_ID });

    await expect(
      createProduct(buildSession(), { code: 'SOFT-1', name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Código de produto já cadastrado.' });
    expect(harness.tx.product.create).not.toHaveBeenCalled();
  });

  it('valida entrada com Zod antes da transação', async () => {
    await expect(createProduct(buildSession(), { code: 'a', name: 'Software Alpha' })).rejects
      .toMatchObject({
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos para produto.',
        details: { code: ['Código deve ter ao menos 2 caracteres.'] },
      });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem config:product:manage', async () => {
    await expect(
      createProduct(buildSession('GESTOR'), { code: 'SOFT-1', name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
