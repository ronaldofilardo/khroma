import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { assertAssetCanBeEnabled } from './contract-item-enable-validation';

beforeEach(resetContractsHarness);

describe('Kit Shared Service & Request Guardrails', () => {
  it('bloqueia ativacao de servico compartilhado quando nenhum hardware do kit esta ativo', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(
      assertAssetCanBeEnabled(
        harness.tx as unknown as TenantTransaction,
        {
          consumerAccountId: data.ACCOUNT_ID,
          parentItemId: null,
          equipmentKitId: 'kit-1',
          product: { active: true, isHardware: false },
        },
        'LIGADO',
      ),
    ).rejects.toThrow('ao menos um equipamento deste kit');
  });
});
