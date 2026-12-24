import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({
  findBySerial: vi.fn(),
  createRecord: vi.fn(),
  executeTransfer: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('./equipment-repository', () => ({
  findEquipmentBySerial: mocks.findBySerial,
  createEquipmentRecord: mocks.createRecord,
  executeRmaTransfer: mocks.executeTransfer,
}));

import { executeRmaReplacement, registerEquipment, validateHardwareForInstallation } from './equipment-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('equipment-service extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registra equipamento e valida seriais no RMA', async () => {
    mocks.createRecord.mockResolvedValueOnce({ id: 'eq-1' });
    expect(await registerEquipment({} as TenantTransaction, session, {} as never)).toEqual({ id: 'eq-1' });

    await expect(executeRmaReplacement({} as TenantTransaction, session, 'SN-1', 'SN-1')).rejects.toThrow();

    mocks.findBySerial.mockResolvedValueOnce(null);
    await expect(executeRmaReplacement({} as TenantTransaction, session, 'SN-1', 'SN-2')).rejects.toThrow('antigo');

    mocks.findBySerial.mockResolvedValueOnce({ id: 'o-1' }).mockResolvedValueOnce(null);
    await expect(executeRmaReplacement({} as TenantTransaction, session, 'SN-1', 'SN-2')).rejects.toThrow('substituto');
  });

  it('valida hardware para instalação (inexistente, outra org, baixado, válido)', async () => {
    expect(await validateHardwareForInstallation({} as TenantTransaction, 'SN-1', 'org-1')).toEqual({ valid: true });

    const tx = { equipmentInventory: {} } as unknown as TenantTransaction;
    mocks.findBySerial.mockResolvedValueOnce(null);
    expect((await validateHardwareForInstallation(tx, 'SN-1', 'org-1')).valid).toBe(false);

    mocks.findBySerial.mockResolvedValueOnce({ assignedOrgId: 'org-2', status: 'CONSIGNADO_INTEGRADOR' });
    expect((await validateHardwareForInstallation(tx, 'SN-1', 'org-1')).valid).toBe(false);

    mocks.findBySerial.mockResolvedValueOnce({ assignedOrgId: 'org-1', status: 'BAIXADO' });
    expect((await validateHardwareForInstallation(tx, 'SN-1', 'org-1')).valid).toBe(false);

    mocks.findBySerial.mockResolvedValueOnce({ assignedOrgId: 'org-1', status: 'CONSIGNADO_INTEGRADOR' });
    expect(await validateHardwareForInstallation(tx, 'SN-1', 'org-1')).toEqual({ valid: true });
  });
});
