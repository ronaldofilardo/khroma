import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, PARTICIPATION_ID, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createParticipation } from './participation-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createParticipation (Participações) (parte 2)', () => {
  it('mantém percentual zero quando não há preço vigente', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.create.mockResolvedValue({ id: PARTICIPATION_ID });

    await createParticipation(buildSession(), {
      productId: PRODUCT_ID,
      actor: 'FORNECEDOR',
      role: 'Fornecedor Fornecedor',
      shareAmount: '10,00',
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sharePercent: 0 }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'FORNECEDOR',
        role: 'Fornecedor Fornecedor',
        sharePercent: '10',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });

  it('recusa papel sem config:participation:manage', async () => {
    await expect(
      createParticipation(buildSession('GESTOR'), {
        productId: PRODUCT_ID,
        actor: 'FORNECEDOR',
        role: 'Fornecedor Fornecedor',
        sharePercent: '10',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
