import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, PARTICIPATION_ID, buildSession } from './catalog-test-data';
import { updateParticipation } from './participation-update-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('updateParticipation (Participações)', () => {
  const openRule = {
    id: PARTICIPATION_ID,
    productId: PRODUCT_ID,
    sharePercent: 25,
    shareAmount: null,
    role: 'Fornecedor Fornecedor',
  };

  it('atualiza papel mantendo o percentual atual', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(openRule);
    harness.tx.productParticipation.update.mockResolvedValue({
      ...openRule,
      role: 'Fornecedor Revisado',
    });

    await updateParticipation(buildSession(), {
      participationId: PARTICIPATION_ID,
      role: 'Fornecedor Revisado',
    });

    expect(harness.tx.productParticipation.update).toHaveBeenCalledWith({
      where: { id: PARTICIPATION_ID },
      data: { sharePercent: 25, shareAmount: null, role: 'Fornecedor Revisado' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'UPDATE_PARTICIPATION' }),
    });
  });

  it('recalcula o percentual quando o valor em R$ muda', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(openRule);
    harness.tx.licensePrice.findFirst.mockResolvedValue({ amount: 100 });
    harness.tx.productParticipation.update.mockResolvedValue(openRule);

    await updateParticipation(buildSession(), {
      participationId: PARTICIPATION_ID,
      shareAmount: '40,00',
    });

    expect(harness.tx.productParticipation.update).toHaveBeenCalledWith({
      where: { id: PARTICIPATION_ID },
      data: expect.objectContaining({ sharePercent: 40, shareAmount: 40 }),
    });
  });

  it('recusa participação inexistente', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(null);

    await expect(
      updateParticipation(buildSession(), { participationId: PARTICIPATION_ID, role: 'Novo papel' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Participação não encontrada.' });
  });

  it('valida percentual acima de 100', async () => {
    await expect(
      updateParticipation(buildSession(), { participationId: PARTICIPATION_ID, sharePercent: '101' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A parcela não pode ultrapassar 100%.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem config:participation:manage', async () => {
    await expect(
      updateParticipation(buildSession('GESTOR'), {
        participationId: PARTICIPATION_ID,
        role: 'Novo papel',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
