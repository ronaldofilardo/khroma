import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { loadServiceOnlyAccount } from './activation-charge-recompose';

const NOW = new Date('2026-12-18T12:00:00.000Z');

describe('loadServiceOnlyAccount (1º boleto B2B)', () => {
  it('usa o preço base da tabela Khroma ignorando margem ativa do integrador', async () => {
    const findMarginMock = vi.fn().mockResolvedValue([
      { productId: 'prod-svc', finalClientAmount: '250.00' },
    ]);
    const tx = {
      consumerAccount: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'acc-1',
          dueDay: 10,
          contractTermMonths: 24,
          items: [
            {
              id: 'svc-1',
              productId: 'prod-svc',
              description: 'Biometria Facial',
              status: 'LIGADO',
              parentItemId: null,
              equipmentKitId: null,
              serialNumber: null,
              isThirdPartyHardware: false,
              product: {
                code: 'KMS-0107',
                active: true,
                isHardware: false,
                hasComodato: false,
                licensePrices: [
                  { termMonths: 24, amount: '139.00', validFrom: new Date('2026-01-01T00:00:00Z'), validTo: null },
                ],
              },
            },
          ],
        }),
      },
      integratorMarginConfig: { findMany: findMarginMock },
    } as unknown as TenantTransaction;

    const result = await loadServiceOnlyAccount(tx, 'org-int', 'acc-1', NOW);

    expect(result?.prices).toEqual([139]);
    expect(result?.monthlyTotal).toBe(139);
    expect(findMarginMock).not.toHaveBeenCalled();
  });
});
