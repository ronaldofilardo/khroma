import { describe, expect, it, vi } from 'vitest';
import { NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { renameEquipmentKit } from './equipment-kit-rename-service';

const KIT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function buildIntegratorSession(): Session {
  return {
    sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-1',
    role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'int@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('renameEquipmentKit', () => {
  it('renomeia o kit e grava auditoria RENAME_EQUIPMENT_KIT', async () => {
    const update = vi.fn().mockResolvedValue({ id: KIT_ID, name: 'Kit Portaria Sul' });
    const auditCreate = vi.fn().mockResolvedValue({});
    currentMockTx = {
      equipmentKit: {
        findFirst: vi.fn().mockResolvedValue({ id: KIT_ID, name: 'Kit de equipamentos', consumerAccountId: 'acc-1' }),
        update,
      },
      auditLog: { create: auditCreate },
    };

    const result = await renameEquipmentKit(buildIntegratorSession(), { kitId: KIT_ID, name: 'Kit Portaria Sul' });

    expect(result).toEqual({ id: KIT_ID, name: 'Kit Portaria Sul' });
    expect(update).toHaveBeenCalledWith({ where: { id: KIT_ID }, data: { name: 'Kit Portaria Sul' } });
    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ action: 'RENAME_EQUIPMENT_KIT' }) });
  });

  it('rejeita nome curto e kit inexistente', async () => {
    await expect(renameEquipmentKit(buildIntegratorSession(), { kitId: KIT_ID, name: 'A' })).rejects.toThrow(ValidationError);

    currentMockTx = { equipmentKit: { findFirst: vi.fn().mockResolvedValue(null) } };
    await expect(renameEquipmentKit(buildIntegratorSession(), { kitId: KIT_ID, name: 'Kit Novo' })).rejects.toThrow(NotFoundError);
  });
});
