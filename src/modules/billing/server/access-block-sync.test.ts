import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './billing-test-harness';
import { openBlock, releaseBlocks } from './access-block-service';
import type { TenantTransaction } from '@/server/tenant-transaction';

beforeEach(() => {
  harness.tx = harness.createTx();
});

describe('access-block-service (sync activation)', () => {
  it('ao abrir bloqueio de conta, transiciona itens ATIVO para BLOQUEADO', async () => {
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'block-1' });
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'item-1', serialNumber: 'SN-999' },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    await openBlock(harness.tx as unknown as TenantTransaction, 'org-1', {
      scope: 'CONTA',
      consumerAccountId: 'acc-1',
      reason: 'Inadimplência de mensalidade',
    });

    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: 'item-1', organizationId: 'org-1' },
      data: { activationStatus: 'BLOQUEADO' },
    });
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: 'SN-999', assignedOrgId: 'org-1' },
      data: { activationStatus: 'BLOQUEADO' },
    });
  });

  it('ao liberar bloqueios de conta, transiciona apenas itens confirmados (BLOQUEADO -> ATIVO)', async () => {
    harness.tx.accessBlock.findMany.mockResolvedValue([
      { id: 'block-1', reason: 'Inadimplência' },
    ]);
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.update.mockResolvedValue({});
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'item-1', serialNumber: null, parentItem: { serialNumber: 'SN-999' } },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const count = await releaseBlocks(harness.tx as unknown as TenantTransaction, 'org-1', {
      scope: 'CONTA',
      consumerAccountId: 'acc-1',
      reason: 'Pagamento efetuado',
    });

    expect(count).toBe(1);
    expect(harness.tx.contractItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          activationStatus: 'BLOQUEADO',
          paymentConfirmedAt: { not: null },
        }),
      }),
    );
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: 'item-1', organizationId: 'org-1' },
      data: { activationStatus: 'ATIVO' },
    });
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: 'SN-999', assignedOrgId: 'org-1' },
      data: { activationStatus: 'ATIVO' },
    });
  });
});
