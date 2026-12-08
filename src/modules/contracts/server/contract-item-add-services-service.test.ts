import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { ACCOUNT_ID, buildSession } from './contracts-service-test-data';
import { FROZEN_NOW } from './contract-item-status-test-data';
import { addAccountServices } from './contract-item-add-services-service';

const SRV_1 = '11111111-1111-4111-8111-111111111111';
const SRV_2 = '22222222-2222-4222-8222-222222222222';
const PARENT_ID = '33333333-3333-4333-8333-333333333333';

beforeEach(() => {
  resetContractsHarness();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('addAccountServices', () => {
  it('adiciona multiplos servicos a equipamento Nao Khroma sem exigir cardapio fixo', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce({ id: ACCOUNT_ID });
    harness.tx.product.findMany.mockResolvedValueOnce([
      { id: SRV_1, code: 'KMS-0105', name: 'Botão S.O.S.', isHardware: false },
      { id: SRV_2, code: 'KMS-0107', name: 'Biometria Facial', isHardware: false },
    ]);
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: PARENT_ID,
        productId: 'prod-lv023',
        status: 'LIGADO',
        product: { isHardware: true, hasComodato: false, active: true },
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: PARENT_ID,
        productId: 'prod-lv023',
        status: 'LIGADO',
        product: { isHardware: true, hasComodato: false, active: true },
      })
      .mockResolvedValueOnce(null);
    harness.tx.productServiceLink.count.mockResolvedValue(0);
    harness.tx.contractItem.create
      .mockResolvedValueOnce({ id: 'child-1', status: 'DESLIGADO' })
      .mockResolvedValueOnce({ id: 'child-2', status: 'DESLIGADO' });

    const result = await addAccountServices(buildSession(), {
      consumerAccountId: ACCOUNT_ID,
      parentItemId: PARENT_ID,
      serviceIds: [SRV_1, SRV_2],
    });

    expect(result).toEqual({ createdCount: 2 });
    expect(harness.tx.contractItem.create).toHaveBeenCalledTimes(2);
    expect(harness.tx.auditLog.create).toHaveBeenCalledTimes(2);
  });

  it('rejeita quando algum servico informado nao existe ou esta inativo', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce({ id: ACCOUNT_ID });
    harness.tx.product.findMany.mockResolvedValueOnce([
      { id: SRV_1, code: 'KMS-0105', name: 'Botão S.O.S.', isHardware: false },
    ]);

    await expect(
      addAccountServices(buildSession(), {
        consumerAccountId: ACCOUNT_ID,
        parentItemId: PARENT_ID,
        serviceIds: [SRV_1, SRV_2],
      }),
    ).rejects.toThrow('inválidos ou inativos');

    expect(harness.tx.contractItem.create).not.toHaveBeenCalled();
  });

  it('rejeita acesso quando a conta nao pertence ao integrador (anti-IDOR)', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce(null);

    await expect(
      addAccountServices(buildSession(), {
        consumerAccountId: ACCOUNT_ID,
        serviceIds: [SRV_1],
      }),
    ).rejects.toThrow('Conta de consumidor não encontrada.');
  });
});
