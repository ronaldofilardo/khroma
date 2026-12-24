import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { getEquipmentsByConsumer } from './equipment-activation-read-service';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    consumerAccount: { findUnique: vi.fn() },
    organization: { findUnique: vi.fn() },
    contractItem: { findMany: vi.fn() },
    accessBlock: { findMany: vi.fn() },
    equipmentInventory: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'sup-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('getEquipmentsByConsumer', () => {
  it('retorna 404 quando consumidor não existe e 403 fora de escopo', async () => {
    mockTx.consumerAccount.findUnique.mockResolvedValueOnce(null);
    await expect(getEquipmentsByConsumer(SUPORTE, 'ca-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.consumerAccount.findUnique.mockResolvedValueOnce({ id: 'ca-1', name: 'Cli', organizationId: 'int-other' });
    mockTx.organization.findUnique.mockResolvedValueOnce({ id: 'int-other', name: 'Int', managerId: 'mgr-other' });
    await expect(getEquipmentsByConsumer({ ...SUPORTE, role: 'INTEGRADOR', scope: 'INTEGRADOR', organizationId: 'int-1' }, 'ca-1')).rejects.toMatchObject({ code: 'FORBIDDEN' });

    mockTx.consumerAccount.findUnique.mockResolvedValueOnce({ id: 'ca-1', name: 'Cli', organizationId: 'int-other' });
    mockTx.organization.findUnique.mockResolvedValueOnce({ id: 'int-other', name: 'Int', managerId: 'mgr-other' });
    await expect(getEquipmentsByConsumer({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR', organizationId: 'mgr-1' }, 'ca-1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('mapeia serviços, equipamentos e bloqueios para SUPORTE e GESTOR', async () => {
    mockTx.consumerAccount.findUnique.mockResolvedValueOnce({ id: 'ca-1', name: 'Cli', organizationId: 'int-1' });
    mockTx.organization.findUnique.mockResolvedValueOnce({ id: 'int-1', name: 'Int 1', managerId: 'mgr-1' });
    mockTx.contractItem.findMany.mockResolvedValueOnce([
      { id: 'ci-1', description: 'Cam', product: { name: 'Câmera', code: 'CAM' }, thirdPartyName: null, serialNumber: 'SN-1', status: 'LIGADO', activationStatus: 'ATIVO', paymentConfirmedAt: null, enabledAt: null, confirmedBy: 'SUPORTE_MANUAL', confirmationReason: 'Motivo' },
      { id: 'ci-2', description: 'Ext', product: null, thirdPartyName: null, serialNumber: null, status: 'DESLIGADO', activationStatus: 'PENDENTE', paymentConfirmedAt: null, enabledAt: null, confirmedBy: null, confirmationReason: null },
    ]);
    mockTx.accessBlock.findMany.mockResolvedValueOnce([{ id: 'b-1', startedAt: new Date(), endedAt: null, reason: 'Atraso' }]);
    mockTx.equipmentInventory.findMany.mockResolvedValueOnce([{ serialNumber: 'SN-1', status: 'INSTALADO', activationStatus: 'ATIVO' }]);

    const res = await getEquipmentsByConsumer(SUPORTE, 'ca-1');
    expect(res.services[0]?.confirmationReason).toBe('Motivo');
    expect(res.services[1]?.productCode).toBe('TERCEIRO');
    expect(res.blocks[0]?.active).toBe(true);
  });
});
