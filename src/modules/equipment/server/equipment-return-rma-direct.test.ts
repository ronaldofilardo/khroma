import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { validateReturnTransition } from '../domain/custody-rules';
import { returnHardwareToGestor } from './equipment-return-service';

function buildSuporteSession(): Session {
  return {
    sessionId: 'sess-sup',
    userId: 'user-sup',
    organizationId: 'org-suporte',
    role: 'SUPORTE',
    scope: 'SUPORTE',
    email: 'suporte@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-ges',
    userId: 'user-ges',
    organizationId: 'org-gestor',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Recolhimento de RMA_DEFEITO e remessa direta do Suporte (Decisão 2A)', () => {
  it('regras de domínio diferenciam quarentena do Gestor e baixa/retorno do Suporte', () => {
    expect(validateReturnTransition('RMA_DEFEITO', 'GESTOR')).toEqual({ valid: true, nextStatus: 'RMA_DEFEITO' });
    expect(validateReturnTransition('RMA_DEFEITO', 'SUPORTE')).toEqual({ valid: true, nextStatus: 'BAIXADO' });
    expect(validateReturnTransition('INSTALADO', 'SUPORTE')).toEqual({ valid: true, nextStatus: 'EM_ESTOQUE' });
  });

  it('permite ao SUPORTE recolher remessa direta (distributorOrgId null) para EM_ESTOQUE', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'eq-direct', serialNumber: 'SN-DIR', status: 'CONSIGNADO_INTEGRADOR',
          currentConsumerAccountId: null, distributorOrgId: null, assignedOrgId: 'org-integ',
          parentInventoryId: null, bundleComponents: [],
        }),
        updateMany,
      },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };

    const result = await returnHardwareToGestor(buildSuporteSession(), 'SN-DIR');

    expect(result.status).toBe('EM_ESTOQUE');
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'eq-direct', status: 'CONSIGNADO_INTEGRADOR' },
      data: expect.objectContaining({ status: 'EM_ESTOQUE', distributorOrgId: null, assignedOrgId: null }),
    });
  });

  it('mantém componente em RMA_DEFEITO protegido de voltar ao estoque vendável na devolução', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'tot-1', serialNumber: 'TOT-01', status: 'CONSIGNADO_INTEGRADOR',
          currentConsumerAccountId: null, distributorOrgId: 'org-gestor', assignedOrgId: 'org-integ',
          parentInventoryId: null,
          bundleComponents: [{ id: 'cam-rma', serialNumber: 'CAM-RMA', status: 'RMA_DEFEITO' }],
        }),
        updateMany,
      },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 2 }) },
    };

    await returnHardwareToGestor(buildGestorSession(), 'TOT-01');

    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['cam-rma'] } },
      data: expect.not.objectContaining({ status: 'ESTOQUE_GESTOR' }),
    });
  });
});
