import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { reserveDemandAllocationOnScan } from './demand-allocation-entry-service';

const fbMock = vi.hoisted(() => vi.fn().mockReturnValue({ allocationId: 'al-1', requestCode: 'REQ-1', destinationLabel: 'Dest' }));
vi.mock('./demand-allocation-feedback', () => ({ buildScanAllocationFeedback: fbMock }));

const SESSION: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('reserveDemandAllocationOnScan', () => {
  it('retorna null quando lote não tem purchaseOrderLineId', async () => {
    const res = await reserveDemandAllocationOnScan(
      {} as unknown as Prisma.TransactionClient, SESSION,
      { id: 'b-1', purchaseOrderId: null, purchaseOrderLineId: null }, 'inv-1',
    );
    expect(res).toBeNull();
  });

  it('reserva alocação PREVISTA e marca PO como RECEBIMENTO_PARCIAL', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValueOnce([{ id: 'al-1' }]),
      purchaseOrderLine: { update: vi.fn().mockResolvedValueOnce({ quantity: 5, receivedQuantity: 2 }) },
      purchaseOrder: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }) },
      demandAllocation: {
        findFirst: vi.fn(),
        update: vi.fn().mockResolvedValueOnce({ id: 'al-1', equipmentRequest: { requestCode: 'REQ-1' } }),
      },
    } as unknown as Prisma.TransactionClient;

    const res = await reserveDemandAllocationOnScan(
      tx, SESSION, { id: 'b-1', purchaseOrderId: 'po-1', purchaseOrderLineId: 'pol-1' }, 'inv-1',
    );
    expect(res?.requestCode).toBe('REQ-1');
    expect(tx.purchaseOrder.updateMany).toHaveBeenCalledTimes(1);
  });

  it('não carrega nomes de clientes ou organizações para ESTOQUISTA', async () => {
    const update = vi.fn().mockResolvedValueOnce({
      id: 'al-1',
      equipmentRequest: { requestCode: 'REQ-1' },
    });
    const tx = {
      $queryRaw: vi.fn().mockResolvedValueOnce([{ id: 'al-1' }]),
      purchaseOrderLine: { update: vi.fn().mockResolvedValueOnce({ quantity: 5, receivedQuantity: 2 }) },
      purchaseOrder: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }) },
      demandAllocation: { findFirst: vi.fn(), update },
    } as unknown as Prisma.TransactionClient;
    const estoquista = { ...SESSION, role: 'ESTOQUISTA', scope: 'ESTOQUISTA' } satisfies Session;

    await reserveDemandAllocationOnScan(
      tx, estoquista, { id: 'b-1', purchaseOrderId: 'po-1', purchaseOrderLineId: 'pol-1' }, 'inv-1',
    );

    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      select: { id: true, equipmentRequest: { select: { requestCode: true } } },
    }));
  });

  it('usa fallback findFirst sem $queryRaw e marca PO como RECEBIDO quando todas as linhas concluem', async () => {
    const tx = {
      purchaseOrderLine: {
        update: vi.fn().mockResolvedValueOnce({ quantity: 2, receivedQuantity: 2 }),
        findMany: vi.fn().mockResolvedValueOnce([{ quantity: 2, receivedQuantity: 2 }]),
      },
      purchaseOrder: { update: vi.fn().mockResolvedValueOnce({}) },
      demandAllocation: { findFirst: vi.fn().mockResolvedValueOnce(null) },
    } as unknown as Prisma.TransactionClient;

    const res = await reserveDemandAllocationOnScan(
      tx, SESSION, { id: 'b-1', purchaseOrderId: 'po-1', purchaseOrderLineId: 'pol-1' }, 'inv-1',
    );
    expect(res).toBeNull();
    expect(tx.purchaseOrder.update).toHaveBeenCalledWith({ where: { id: 'po-1' }, data: { status: 'RECEBIDO' } });
  });
});
