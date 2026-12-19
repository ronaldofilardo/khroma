import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, PARTICIPATION_ID, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createParticipation } from './participation-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createParticipation (Participações) (parte 1)', () => {
  it('cria regra em RASCUNHO com percentual informado', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue({ amount: 100 });
    harness.tx.productParticipation.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.create.mockResolvedValue({ id: PARTICIPATION_ID });

    const result = await createParticipation(buildSession(), {
      productId: PRODUCT_ID,
      actor: 'FORNECEDOR',
      role: 'Fornecedor Fornecedor',
      sharePercent: '10',
      validFrom: FUTURE_VIGENCY,
    });

    expect(result.id).toBe(PARTICIPATION_ID);
    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: 'RASCUNHO', sharePercent: 10, shareAmount: null }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_PARTICIPATION' }),
    });
  });

  it('exige parcela em R$ ou em %', async () => {
    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'FORNECEDOR',
        role: 'Fornecedor Fornecedor',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Informe a parcela da receita em R$ ou em %.',
      details: { shareAmount: ['Informe a parcela em R$.'] },
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa percentual menor ou igual a zero', async () => {
    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'FORNECEDOR',
        role: 'Fornecedor Fornecedor',
        sharePercent: '0',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A parcela deve ser maior que zero.',
      details: { sharePercent: ['A parcela deve ser maior que zero.'] },
    });
  });

  it('recusa percentual acima de 100', async () => {
    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'FORNECEDOR',
        role: 'Fornecedor Fornecedor',
        sharePercent: '101',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A parcela não pode ultrapassar 100%.',
    });
  });

  it('calcula o percentual a partir do valor em R$ e do preço vigente', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue({ amount: 100 });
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
      data: expect.objectContaining({ sharePercent: 10, shareAmount: 10 }),
    });
  });
});
