import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { activateServicesForCharge } from './service-activation-service';

describe('activateServicesForCharge — serviço compartilhado de kit', () => {
  it('sincroniza EquipmentInventory de todos os hardwares do kit quando servico nao tem parentItem', async () => {
    const invUpdateMany = vi.fn().mockResolvedValue({ count: 2 });
    const tx = {
      chargeItem: {
        findMany: vi.fn().mockResolvedValue([{ contractItemId: 'svc-kit-1', contractItemLinks: [] }]),
      },
      contractItem: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([{ id: 'svc-kit-1', serialNumber: null, equipmentKitId: 'kit-1', parentItem: null, latitude: -23.55052, longitude: -46.63331 }])
          .mockResolvedValueOnce([{ serialNumber: 'SN-KIT-A' }, { serialNumber: 'SN-KIT-B' }]),
        update: vi.fn().mockResolvedValue({}),
      },
      equipmentInventory: { updateMany: invUpdateMany },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    } as unknown as TenantTransaction;

    const result = await activateServicesForCharge(
      tx,
      { id: 'chg-1', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'SUPORTE_MANUAL',
      'Comprovante validado',
      'user-sup',
    );

    expect(result.activatedCount).toBe(1);
    expect(invUpdateMany).toHaveBeenCalledWith({
      where: { serialNumber: { in: ['SN-KIT-A', 'SN-KIT-B'] }, assignedOrgId: 'org-1' },
      data: { activationStatus: 'ATIVO' },
    });
  });
});
