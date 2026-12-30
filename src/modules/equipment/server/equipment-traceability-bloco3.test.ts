import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { scanEquipmentSerialToBatch } from './equipment-scanner-service';
import { removeScannedSerialFromBatch } from './equipment-scanner-remove-service';
import { confirmHardwareReceipt } from './equipment-receipt-service';
import { getEquipmentMovementTimeline } from './equipment-movement-read';

function buildSession(role: 'SUPORTE' | 'INTEGRADOR', orgId: string): Session {
  return {
    sessionId: 'sess-b3', userId: 'user-b3', organizationId: orgId,
    role, scope: role, email: 'trace@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  setEquipmentBatchContext: vi.fn(),
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Rastreabilidade ponta-a-ponta (Bloco 3)', () => {
  it('scan grava movimento EM_ESTOQUE e remoção estorna movimento inicial antes do delete', async () => {
    const createMov = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue({ id: 'b-1', status: 'ABERTO', expectedQuantity: 2, productId: 'p-1', _count: { inventories: 0 } }),
        update: vi.fn().mockResolvedValue({}),
      },
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'inv-1', serialNumber: 'SN-10' }),
      },
      equipmentMovement: { createMany: createMov },
    };
    await scanEquipmentSerialToBatch(buildSession('SUPORTE', 'org-sup'), { batchId: 'b-1', rawSerial: 'SN-10' });
    expect(createMov).toHaveBeenCalledWith({
      data: [expect.objectContaining({ inventoryId: 'inv-1', fromStatus: null, toStatus: 'EM_ESTOQUE' })],
    });

    const deleteMov = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentBatch: { findUnique: vi.fn().mockResolvedValue({ id: 'b-1', status: 'EM_RECEBIMENTO' }), update: vi.fn() },
      equipmentInventory: {
        findFirst: vi.fn().mockResolvedValue({ id: 'inv-1', _count: { movements: 1, fulfillments: 0 } }),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        count: vi.fn().mockResolvedValue(0),
      },
      equipmentMovement: { deleteMany: deleteMov },
    };
    await removeScannedSerialFromBatch(buildSession('SUPORTE', 'org-sup'), { batchId: 'b-1', serialNumber: 'SN-10' });
    expect(deleteMov).toHaveBeenCalledWith({
      where: { inventoryId: 'inv-1', fromStatus: null, toStatus: 'EM_ESTOQUE' },
    });
  });

  it('bloqueia remoção no scanner se o serial já teve movimentação posterior', async () => {
    activeMockTx = {
      equipmentBatch: { findUnique: vi.fn().mockResolvedValue({ id: 'b-1', status: 'EM_RECEBIMENTO' }) },
      equipmentInventory: {
        findFirst: vi.fn().mockResolvedValue({ id: 'inv-1', _count: { movements: 2, fulfillments: 0 } }),
      },
      equipmentMovement: { deleteMany: vi.fn() },
    };
    await expect(
      removeScannedSerialFromBatch(buildSession('SUPORTE', 'org-sup'), { batchId: 'b-1', serialNumber: 'SN-10' }),
    ).rejects.toThrow('já movimentado');
  });

  it('confirmHardwareReceipt grava fromOrgId do distribuidor e timeline resolve nomes em lote', async () => {
    const createMov = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{
          id: 'inv-2', serialNumber: 'SN-20', status: 'EM_TRANSITO_INTEGRADOR',
          distributorOrgId: 'org-dist', assignedOrgId: 'org-int', parentInventoryId: null, _count: { bundleComponents: 0 },
        }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: {
        findMany: vi.fn().mockResolvedValue([{ inventoryId: 'inv-2', requestId: 'req-20' }]),
        createMany: createMov,
      },
    };
    await confirmHardwareReceipt(buildSession('INTEGRADOR', 'org-int'), ['SN-20'], 'INTEGRADOR');
    expect(createMov).toHaveBeenCalledWith({
      data: [expect.objectContaining({ fromOrgId: 'org-dist', toOrgId: 'org-int', requestId: 'req-20' })],
    });

    activeMockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          serialNumber: 'SN-20', status: 'CONSIGNADO_INTEGRADOR', activationStatus: null,
          replacedBySerial: null, replacesSerial: 'SN-19',
          product: { code: 'TOT01', name: 'Totem' }, parentInventory: null, bundleComponents: [],
          movements: [{
            id: 'mov-1', fromStatus: 'EM_TRANSITO_INTEGRADOR', toStatus: 'CONSIGNADO_INTEGRADOR',
            fromOrgId: 'org-dist', toOrgId: 'org-int', requestId: 'req-20',
            request: { requestCode: 'PED-2026-00020' },
            reason: 'Aceite', occurredAt: new Date('2026-12-08T12:00:00Z'),
          }],
        }),
      },
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'org-dist', name: 'Dist SP' }, { id: 'org-int', name: 'Integ RJ' }]) },
    };
    const timeline = await getEquipmentMovementTimeline(buildSession('INTEGRADOR', 'org-int'), 'SN-20');
    expect(timeline.replacesSerial).toBe('SN-19');
    expect(timeline.movements[0]?.fromOrgName).toBe('Dist SP');
    expect(timeline.movements[0]?.requestCode).toBe('PED-2026-00020');
  });
});
