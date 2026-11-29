import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, productRecord, buildSession } from './catalog-test-data';
import { updateProduct } from './product-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('updateProduct (Produtos)', () => {
  it('mescla campos ausentes com os valores atuais e audita antes/depois', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue({ ...productRecord, name: 'Novo Nome' });

    const result = await updateProduct(buildSession(), { productId: PRODUCT_ID });

    expect(result.name).toBe('Novo Nome');
    expect(harness.tx.product.update).toHaveBeenCalledWith({
      where: { id: PRODUCT_ID },
      data: expect.objectContaining({ name: 'Software Alpha', active: true }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'UPDATE_PRODUCT',
        before: expect.objectContaining({ name: 'Software Alpha' }),
        after: expect.objectContaining({ name: 'Novo Nome' }),
      }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);

    await expect(updateProduct(buildSession(), { productId: PRODUCT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Produto não encontrado.',
    });
  });

  it('recusa produto excluído por soft delete', async () => {
    harness.tx.product.findUnique.mockResolvedValue({
      ...productRecord,
      deletedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    await expect(updateProduct(buildSession(), { productId: PRODUCT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Produto não encontrado.',
    });
  });

  it('valida productId com UUID', async () => {
    await expect(updateProduct(buildSession(), { productId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para produto.',
      details: { productId: ['ID de produto inválido.'] },
    });
  });
});
