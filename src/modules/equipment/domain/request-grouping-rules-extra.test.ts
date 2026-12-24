import { describe, expect, it } from 'vitest';
import { groupEquipmentRequests } from './request-grouping-rules';

describe('groupEquipmentRequests extra', () => {
  it('agrupa por kit com nome de fallback e por conta/requesterOrg', () => {
    const groups = groupEquipmentRequests([
      {
        id: 'r-1', quantity: 2, status: 'ATENDIDO',
        product: { id: 'p-1', code: 'C1', name: 'Cam 1' },
        contractItem: { equipmentKitId: 'k-1', equipmentKit: null },
        fulfillments: [{ inventory: { serialNumber: 'SN-1' } }],
      },
      {
        id: 'r-2', quantity: 1, status: 'PENDENTE',
        product: { id: 'p-2', code: 'C2', name: 'Cam 2' },
        requesterOrg: { id: 'org-1' },
      },
      {
        id: 'r-3', quantity: 3, status: 'PENDENTE',
        product: { id: 'p-2', code: 'C2', name: 'Cam 2' },
      },
    ]);

    expect(groups).toHaveLength(3);
    expect(groups[0]).toMatchObject({
      groupKey: 'kit:k-1',
      title: 'Kit — Cam 1',
      fulfilledUnits: 2,
      pendingUnits: 0,
      serialNumbers: ['SN-1'],
    });
    expect(groups[1]?.groupKey).toBe('acc:org-1:p-2:PENDENTE');
    expect(groups[2]?.groupKey).toBe('acc:none:p-2:PENDENTE');
  });
});
