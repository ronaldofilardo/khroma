import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const { mockTx, ensureChargeMock } = vi.hoisted(() => ({
  mockTx: {
    contractItem: { findMany: vi.fn(), update: vi.fn(), count: vi.fn() },
    equipmentInventory: { updateMany: vi.fn(), findMany: vi.fn() },
    auditLog: { create: vi.fn() },
  },
  ensureChargeMock: vi.fn().mockResolvedValue('charge-123'),
}));

vi.mock('@/server/tenant-transaction', () => ({ executeTenantTransaction: vi.fn((_s, _p, cb) => cb(mockTx)) }));
vi.mock('./consumer-crm-service', () => ({ lockConsumerAccount: vi.fn(), reconcileConsumerAccountCrmService: vi.fn() }));
vi.mock('./contract-item-enable-validation', () => ({ assertAssetCanBeEnabled: vi.fn() }));
vi.mock('@/modules/billing/server/commercial-terms-commitment', () => ({ lockAccountCommercialTermsOnCommitment: vi.fn() }));
vi.mock('@/modules/billing/server/activation-charge-tx-service', () => ({ ensureActivationChargeInTx: ensureChargeMock }));

import { activateCreatedAssetBundle } from './contract-item-immediate-activation';

const session: Session = {
  sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'integ@khroma.local',
  expiresAt: new Date(Date.now() + 3600000),
};

describe('activateCreatedAssetBundle', () => {
  it('liga hardware antes do servico filho, sincroniza inventario e gera 1a licenca', async () => {
    const updateOrder: string[] = [];
    mockTx.contractItem.findMany.mockResolvedValue([
      { id: 'srv-1', parentItemId: 'hw-1', equipmentKitId: null, serialNumber: null, status: 'DESLIGADO', activationStatus: 'DESATIVADO', product: { id: 'p-srv', code: 'SRV', name: 'Srv', isHardware: false, active: true } },
      { id: 'hw-1', parentItemId: null, equipmentKitId: null, serialNumber: 'TOT-01', status: 'DESLIGADO', activationStatus: 'DESATIVADO', product: { id: 'p-hw', code: 'HW', name: 'Totem', isHardware: true, active: true } },
    ]);
    mockTx.contractItem.update.mockImplementation(async ({ where }: { where: { id: string } }) => { updateOrder.push(where.id); return {}; });
    mockTx.equipmentInventory.findMany.mockResolvedValue([{ id: 'inv-1' }]);
    ensureChargeMock.mockResolvedValue('charge-123');

    const result = await activateCreatedAssetBundle(session, { consumerAccountId: 'acc-1', assetId: 'hw-1' });
    expect(updateOrder).toEqual(['hw-1', 'srv-1']);
    expect(result).toEqual({ enabledCount: 2, activationChargeId: 'charge-123' });
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalled();
    expect(ensureChargeMock).toHaveBeenCalledTimes(1);
  });
});
