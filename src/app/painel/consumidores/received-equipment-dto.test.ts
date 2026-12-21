import { describe, expect, it } from 'vitest';
import { extractPendingReceivedForAccount } from './received-equipment-dto';

const baseProduct = { id: 'prod-totem', code: 'TOT-01', name: 'Totem LED' };

describe('extractPendingReceivedForAccount', () => {
  it('filtra equipamento recebido diretamente para o cliente com câmeras acopladas', () => {
    const stock = [
      {
        id: 'inv-1',
        serialNumber: 'TOT0001',
        batch: { code: 'L-10' },
        product: baseProduct,
        bundleComponents: [{ serialNumber: 'CAM-01' }, { serialNumber: 'CAM-02' }],
        fulfillments: [{ request: { requestCode: 'PED-01', consumerAccountId: 'acc-1', contractItemId: null } }],
      },
      {
        id: 'inv-2',
        serialNumber: 'TOT0002',
        product: baseProduct,
        fulfillments: [{ request: { requestCode: 'PED-02', consumerAccountId: 'acc-other', contractItemId: null } }],
      },
    ];

    const result = extractPendingReceivedForAccount(stock, 'acc-1', []);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      serialNumber: 'TOT0001',
      requestCode: 'PED-01',
      bundleComponentSerials: ['CAM-01', 'CAM-02'],
      targetContractItemId: null,
    });
  });

  it('resolve cliente e contractItemId via originRequest quando escalonado', () => {
    const stock = [
      {
        id: 'inv-3',
        serialNumber: 'TOT0003',
        product: baseProduct,
        fulfillments: [
          {
            request: {
              requestCode: 'PED-SUP',
              consumerAccountId: null,
              contractItemId: null,
              originRequest: { consumerAccountId: 'acc-1', contractItemId: 'ci-open' },
            },
          },
        ],
      },
    ];

    const result = extractPendingReceivedForAccount(stock, 'acc-1', [
      { id: 'ci-open', serialNumber: null, replacedByItemId: null },
    ]);
    expect(result[0]?.targetContractItemId).toBe('ci-open');
  });

  it('ignora targetContractItemId quando o ativo já possui serial vinculado', () => {
    const stock = [
      {
        id: 'inv-4',
        serialNumber: 'TOT0004',
        product: baseProduct,
        fulfillments: [{ request: { requestCode: 'PED-04', consumerAccountId: 'acc-1', contractItemId: 'ci-filled' } }],
      },
    ];

    const result = extractPendingReceivedForAccount(stock, 'acc-1', [
      { id: 'ci-filled', serialNumber: 'SN-OLD', replacedByItemId: null },
    ]);
    expect(result[0]?.targetContractItemId).toBeNull();
  });
});
