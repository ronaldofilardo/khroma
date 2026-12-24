import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { rollbackDemandAllocationOnRemoval } from './demand-allocation-rollback';

describe('rollbackDemandAllocationOnRemoval', () => {
  it('reverte reserva para PREVISTA e recalcula receivedQuantity e status do PO', async () => {
    const mockTx = {
      demandAllocation: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      purchaseOrderLine: {
        findUnique: vi.fn().mockResolvedValue({ id: 'line-1', receivedQuantity: 2 }),
        update: vi.fn().mockResolvedValue({ id: 'line-1', receivedQuantity: 1 }),
        findMany: vi.fn().mockResolvedValue([{ quantity: 3, receivedQuantity: 1 }]),
      },
      purchaseOrder: { update: vi.fn().mockResolvedValue({ id: 'po-1', status: 'RECEBIMENTO_PARCIAL' }) },
    } as unknown as TenantTransaction;

    await rollbackDemandAllocationOnRemoval(
      mockTx, 'actor-1',
      { purchaseOrderId: 'po-1', purchaseOrderLineId: 'line-1' },
      'inv-1',
    );

    expect(mockTx.demandAllocation.updateMany).toHaveBeenCalledWith({
      where: { inventoryId: 'inv-1', status: 'RESERVADA' },
      data: { status: 'PREVISTA', inventoryId: null, updatedBy: 'actor-1' },
    });
    expect(mockTx.purchaseOrderLine.update).toHaveBeenCalledWith({
      where: { id: 'line-1' },
      data: { receivedQuantity: 1 },
    });
    expect(mockTx.purchaseOrder.update).toHaveBeenCalledWith({
      where: { id: 'po-1' },
      data: { status: 'RECEBIMENTO_PARCIAL', updatedBy: 'actor-1' },
    });
  });

  it('reverte status do PO para ENVIADO quando receivedQuantity zera', async () => {
    const mockTx = {
      demandAllocation: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      purchaseOrderLine: {
        findUnique: vi.fn().mockResolvedValue({ id: 'line-1', receivedQuantity: 1 }),
        update: vi.fn().mockResolvedValue({ id: 'line-1', receivedQuantity: 0 }),
        findMany: vi.fn().mockResolvedValue([{ quantity: 2, receivedQuantity: 0 }]),
      },
      purchaseOrder: { update: vi.fn().mockResolvedValue({ id: 'po-1', status: 'ENVIADO' }) },
    } as unknown as TenantTransaction;

    await rollbackDemandAllocationOnRemoval(
      mockTx, 'actor-1',
      { purchaseOrderId: 'po-1', purchaseOrderLineId: 'line-1' },
      'inv-1',
    );

    expect(mockTx.purchaseOrder.update).toHaveBeenCalledWith({
      where: { id: 'po-1' },
      data: { status: 'ENVIADO', updatedBy: 'actor-1' },
    });
  });
});
