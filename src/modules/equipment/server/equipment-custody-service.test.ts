import { describe, it, expect, vi } from 'vitest';
import {
  dispatchHardwareFromGestor,
  confirmHardwareReceipt,
  returnHardwareToGestor,
} from './equipment-custody-service';
import type { Session } from '@/server/session';

function buildGestorSession(orgId = 'org-gestor-1'): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: orgId,
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@distribuidora.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('Equipment Custody Service', () => {
  it('despacha hardware para integrador da equipe regional do gestor', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integ-1',
          isDistributor: false,
          managerId: 'org-gestor-1',
        }),
      },
      equipmentInventory: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    currentMockTx = mockTx;

    const session = buildGestorSession('org-gestor-1');
    const result = await dispatchHardwareFromGestor(session, {
      serialNumbers: ['TOT-2026-001'],
      integratorOrgId: 'org-integ-1',
    });

    expect(result.count).toBe(1);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: {
        serialNumber: { in: ['TOT-2026-001'] },
        distributorOrgId: 'org-gestor-1',
        status: 'ESTOQUE_GESTOR',
      },
      data: { assignedOrgId: 'org-integ-1', status: 'EM_TRANSITO_INTEGRADOR' },
    });
  });

  it('confirma recebimento de totem em trânsito', async () => {
    const mockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([
          {
            serialNumber: 'TOT-2026-002',
            status: 'EM_TRANSITO_GESTOR',
            distributorOrgId: 'org-gestor-1',
            assignedOrgId: null,
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    currentMockTx = mockTx;

    const session = buildGestorSession('org-gestor-1');
    const result = await confirmHardwareReceipt(session, ['TOT-2026-002'], 'GESTOR');

    expect(result.count).toBe(1);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: { in: ['TOT-2026-002'] } },
      data: { status: 'ESTOQUE_GESTOR' },
    });
  });

  it('recolhe equipamento e desliga contrato ativo', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'eq-1',
          status: 'INSTALADO',
          currentConsumerAccountId: 'consumer-1',
          distributorOrgId: 'org-gestor-1',
        }),
        update: vi.fn().mockResolvedValue({
          serialNumber: 'TOT-2026-003',
          status: 'ESTOQUE_GESTOR',
        }),
      },
      contractItem: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    currentMockTx = mockTx;

    const session = buildGestorSession('org-gestor-1');
    const result = await returnHardwareToGestor(session, 'TOT-2026-003');

    expect(result.status).toBe('ESTOQUE_GESTOR');
    expect(mockTx.contractItem.updateMany).toHaveBeenCalled();
  });
});
