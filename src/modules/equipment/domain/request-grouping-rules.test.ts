import { describe, expect, it } from 'vitest';
import { groupEquipmentRequests, type GroupableEquipmentRequest } from './request-grouping-rules';

function makeRequest(overrides: Partial<GroupableEquipmentRequest>): GroupableEquipmentRequest {
  return {
    id: 'req-1',
    quantity: 1,
    status: 'PENDENTE',
    consumerAccountId: 'acc-1',
    product: { id: 'prod-1', code: 'CAM-01', name: 'Câmera IP' },
    requesterOrg: { id: 'org-int-1' },
    contractItem: null,
    fulfillments: [],
    _count: { fulfillments: 0 },
    ...overrides,
  };
}

describe('request-grouping-rules', () => {
  it('agrupa pedidos do mesmo kit pelo equipmentKitId somando unidades e seriais', () => {
    const groups = groupEquipmentRequests([
      makeRequest({
        id: 'r1',
        status: 'ATENDIDO',
        contractItem: { equipmentKitId: 'kit-1', equipmentKit: { name: 'Kit Loja A' } },
        fulfillments: [{ inventory: { serialNumber: 'SN-1' } }],
        _count: { fulfillments: 1 },
      }),
      makeRequest({
        id: 'r2',
        status: 'PENDENTE',
        product: { id: 'prod-2', code: 'TOT-01', name: 'Totem' },
        contractItem: { equipmentKitId: 'kit-1', equipmentKit: { name: 'Kit Loja A' } },
      }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      isKitGroup: true,
      title: 'Kit — Kit Loja A',
      totalUnits: 2,
      fulfilledUnits: 1,
      pendingUnits: 1,
      serialNumbers: ['SN-1'],
    });
  });

  it('usa fallback consumidor + produto + status quando não há kit', () => {
    const groups = groupEquipmentRequests([
      makeRequest({ id: 'r1', consumerAccountId: 'acc-1' }),
      makeRequest({ id: 'r2', consumerAccountId: 'acc-1' }),
      makeRequest({ id: 'r3', consumerAccountId: 'acc-2' }),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ totalUnits: 2 });
    expect(groups[1]).toMatchObject({ totalUnits: 1 });
  });
});
