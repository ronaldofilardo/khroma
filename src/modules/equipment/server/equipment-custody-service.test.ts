import { describe, it, expect, vi } from 'vitest';
import {
  dispatchHardwareFromGestor,
  confirmHardwareReceipt,
  returnHardwareToGestor,
} from './equipment-custody-service';
import type { Session } from '@/server/session';

function buildGestorSession(orgId = 'org-gestor-1'): Session {
  return {
    sessionId: 'sess-gestor', userId: 'user-gestor', organizationId: orgId,
    role: 'GESTOR', scope: 'GESTOR', email: 'gestor@distribuidora.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('Equipment Custody Service', () => {
  it('despacha hardware para integrador da equipe regional do gestor', async () => {
    const mockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org-integ-1', isDistributor: false, managerId: 'org-gestor-1' }) },
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor-1',
          requesterOrgId: 'org-integ-1', productId: 'prod-1', quantity: 1, isKit: false,
          status: 'PENDENTE', responseNotes: null, _count: { fulfillments: 0 },
        }),
        update: vi.fn().mockResolvedValue({ id: 'req-1' }),
      },
      equipmentRequestFulfillment: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{ id: 'eq-1', serialNumber: 'TOT-2026-001', productId: 'prod-1' }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    currentMockTx = mockTx;

    const result = await dispatchHardwareFromGestor(buildGestorSession('org-gestor-1'), {
      serialNumbers: ['TOT-2026-001'],
      integratorOrgId: 'org-integ-1',
      requestId: 'req-1',
    });

    expect(result.count).toBe(1);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['eq-1'] }, distributorOrgId: 'org-gestor-1', status: 'ESTOQUE_GESTOR' },
      data: { assignedOrgId: 'org-integ-1', status: 'EM_TRANSITO_INTEGRADOR', reservedForRequestId: null, updatedBy: 'user-gestor' },
    });
    expect(mockTx.equipmentMovement.createMany).toHaveBeenCalled();
  });

  it('permite despacho avulso do gestor para integrador sem pedido vinculado', async () => {
    const mockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org-integ-1', isDistributor: false, managerId: 'org-gestor-1' }) },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{ id: 'eq-9', serialNumber: 'TOT-AVULSO-1', productId: 'prod-1' }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    currentMockTx = mockTx;

    const result = await dispatchHardwareFromGestor(buildGestorSession('org-gestor-1'), {
      serialNumbers: ['TOT-AVULSO-1'],
      integratorOrgId: 'org-integ-1',
    });

    expect(result.count).toBe(1);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalled();
  });

  it('confirma recebimento de totem em trânsito', async () => {
    const mockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{
          id: 'eq-2', serialNumber: 'TOT-2026-002', status: 'EM_TRANSITO_GESTOR',
          distributorOrgId: 'org-gestor-1', assignedOrgId: null, parentInventoryId: null,
          _count: { bundleComponents: 0 },
        }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    currentMockTx = mockTx;

    const result = await confirmHardwareReceipt(buildGestorSession('org-gestor-1'), ['TOT-2026-002'], 'GESTOR');

    expect(result.count).toBe(1);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['eq-2'] }, status: 'EM_TRANSITO_GESTOR' },
      data: { status: 'ESTOQUE_GESTOR', updatedBy: 'user-gestor' },
    });
    expect(mockTx.equipmentMovement.createMany).toHaveBeenCalled();
  });

  it('recolhe equipamento, limpa residuo de custodia e desliga contrato ativo', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'eq-1', serialNumber: 'TOT-2026-003', status: 'INSTALADO',
          currentConsumerAccountId: 'consumer-1', distributorOrgId: 'org-gestor-1',
          assignedOrgId: 'org-integ-1', parentInventoryId: null, bundleComponents: [],
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      contractItem: {
        findMany: vi.fn().mockResolvedValue([{ id: 'ci-1', organizationId: 'org-integ-1' }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    currentMockTx = mockTx;

    const result = await returnHardwareToGestor(buildGestorSession('org-gestor-1'), 'TOT-2026-003');

    expect(result.status).toBe('ESTOQUE_GESTOR');
    expect(mockTx.contractItem.updateMany).toHaveBeenCalledTimes(2);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { id: 'eq-1', status: 'INSTALADO' },
      data: expect.objectContaining({
        status: 'ESTOQUE_GESTOR', assignedOrgId: null, currentConsumerAccountId: null,
        installedAt: null, activationStatus: null,
      }),
    });
  });
});
