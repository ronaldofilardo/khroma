import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { confirmHardwareReceipt } from './equipment-receipt-service';

function buildIntegradorSession(): Session {
  return {
    sessionId: 'sess-rec', userId: 'user-rec', organizationId: 'org-int',
    role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'rec@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('confirmHardwareReceipt — vínculo com requestId de despacho', () => {
  it('propaga requestId do último movimento de despacho ao confirmar recebimento', async () => {
    const createMov = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{
          id: 'inv-10', serialNumber: 'SN-100', status: 'EM_TRANSITO_INTEGRADOR',
          distributorOrgId: 'org-dist', assignedOrgId: 'org-int', parentInventoryId: null, _count: { bundleComponents: 0 },
        }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: {
        findMany: vi.fn().mockResolvedValue([{ inventoryId: 'inv-10', requestId: 'req-atual' }]),
        createMany: createMov,
      },
    };
    await confirmHardwareReceipt(buildIntegradorSession(), ['SN-100'], 'INTEGRADOR');
    expect(createMov).toHaveBeenCalledWith({
      data: [expect.objectContaining({ inventoryId: 'inv-10', requestId: 'req-atual' })],
    });
  });

  it('mantém requestId null quando último despacho foi avulso pós-devolução', async () => {
    const createMov = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{
          id: 'inv-11', serialNumber: 'SN-101', status: 'EM_TRANSITO_INTEGRADOR',
          distributorOrgId: 'org-dist', assignedOrgId: 'org-int', parentInventoryId: null, _count: { bundleComponents: 0 },
        }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: {
        findMany: vi.fn().mockResolvedValue([
          { inventoryId: 'inv-11', requestId: null },
          { inventoryId: 'inv-11', requestId: 'req-antigo-rma' },
        ]),
        createMany: createMov,
      },
    };
    await confirmHardwareReceipt(buildIntegradorSession(), ['SN-101'], 'INTEGRADOR');
    expect(createMov).toHaveBeenCalledWith({
      data: [expect.objectContaining({ inventoryId: 'inv-11', requestId: null })],
    });
  });
});
