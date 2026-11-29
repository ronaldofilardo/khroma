import { describe, it, expect, vi } from 'vitest';
import {
  registerEquipment,
  executeRmaReplacement,
  validateHardwareForInstallation,
} from './equipment-service';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

function buildSession(role: Session['role'] = 'SUPORTE'): Session {
  return {
    sessionId: 'sess-01',
    userId: 'user-01',
    organizationId: 'org-suporte',
    role,
    scope: 'SUPORTE',
    email: 'suporte@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('Equipment Service (Inventário & Validação)', () => {
  it('registra equipamento com permissão de suporte', async () => {
    const mockTx = {
      equipmentInventory: {
        create: vi.fn().mockResolvedValue({ id: 'eq-1', serialNumber: 'TOT-001' }),
      },
    };
    const session = buildSession('SUPORTE');
    const result = await registerEquipment(mockTx as unknown as TenantTransaction, session, {
      serialNumber: 'TOT-001',
      productId: 'prod-tot01',
      assignedOrgId: 'org-integrador-1',
    });
    expect(result.serialNumber).toBe('TOT-001');
  });

  it('valida rejeição de equipamento consignado a outro integrador', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          serialNumber: 'TOT-001',
          assignedOrgId: 'org-outro-integrador',
          status: 'CONSIGNADO_INTEGRADOR',
        }),
      },
    };
    const check = await validateHardwareForInstallation(mockTx as unknown as TenantTransaction, 'TOT-001', 'org-meu-integrador');
    expect(check.valid).toBe(false);
    expect(check.reason).toContain('não está consignado à sua organização');
  });

  it('processa RMA e transfere meses de comodato', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({
            serialNumber: 'TOT-OLD',
            comodatoMonthsTotal: 24,
            comodatoMonthsElapsed: 6,
          })
          .mockResolvedValueOnce({
            serialNumber: 'TOT-NEW',
            comodatoMonthsTotal: 24,
            comodatoMonthsElapsed: 0,
          }),
        update: vi.fn().mockResolvedValue({ serialNumber: 'TOT-NEW', comodatoMonthsElapsed: 6 }),
      },
    };
    const session = buildSession('SUPORTE');
    const result = await executeRmaReplacement(mockTx as unknown as TenantTransaction, session, 'TOT-OLD', 'TOT-NEW');
    expect(result.comodatoMonthsElapsed).toBe(6);
  });
});
