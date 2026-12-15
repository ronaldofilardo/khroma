import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { appendToEquipmentKit } from './equipment-kit-append-service';
import { addAccountServices } from './contract-item-add-services-service';

const ACC = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const KIT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const HW = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SVC = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

const session: Session = {
  sessionId: 'sess-1',
  userId: 'int-1',
  organizationId: 'org-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  email: 'int@khroma.test',
  expiresAt: new Date('2027-01-01T00:00:00Z'),
};

beforeEach(() => {
  resetContractsHarness();
  vi.clearAllMocks();
});

describe('guardas P2 do kit e adição de serviços', () => {
  it('appendToEquipmentKit consulta todos os itens do kit (inclusive filhos) e recusa duplicata como compartilhado', async () => {
    const mockTx = {
      ...harness.tx,
      equipmentKit: { findFirst: vi.fn().mockResolvedValue({ id: KIT, name: 'Kit 1' }) },
      contractItem: {
        findMany: vi.fn().mockResolvedValue([
          { productId: HW, product: { isHardware: true } },
          { productId: SVC, product: { isHardware: false } },
        ]),
      },
    };
    harness.tx = mockTx as unknown as typeof harness.tx;

    await expect(
      appendToEquipmentKit(session, {
        consumerAccountId: ACC,
        kitId: KIT,
        items: [],
        serviceIds: [SVC],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(mockTx.contractItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { equipmentKitId: KIT, replacedByItemId: null, deletedAt: null },
      }),
    );
  });

  it('addAccountServices recusa serviço sem preço de licença vigente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({ id: ACC });
    harness.tx.product.findMany.mockResolvedValue([
      { id: SVC, code: 'SRV-1', name: 'Monitoramento', isHardware: false, licensePrices: [] },
    ]);

    await expect(
      addAccountServices(session, {
        consumerAccountId: ACC,
        serviceIds: [SVC],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(harness.tx.contractItem.create).not.toHaveBeenCalled();
  });
});
