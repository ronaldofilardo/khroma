import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { assertAssetCanBeEnabled } from './contract-item-enable-validation';
import { createGroupedEquipmentRequestsForKit } from './kit-equipment-request-service';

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

  it('rejeita soma agrupada acima de 100 unidades por produto no kit', async () => {
    harness.tx.organization.findUnique.mockResolvedValue({
      id: 'org-1',
      managerId: null,
      manager: null,
    });

    await expect(
      createGroupedEquipmentRequestsForKit(
        harness.tx as unknown as TenantTransaction,
        data.buildSession(),
        data.ACCOUNT_ID,
        'Kit Grande',
        [
          { kind: 'catalogRequest', productId: data.PRODUCT_ID, description: 'Totem A', quantity: 60 },
          { kind: 'catalogRequest', productId: data.PRODUCT_ID, description: 'Totem B', quantity: 50 },
        ],
      ),
    ).rejects.toThrow('100 unidades');
  });
});
