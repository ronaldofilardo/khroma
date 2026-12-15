import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import {
  syncComodatoElapsedOnInventory,
  transferComodatoLinksOnRma,
} from './comodato-inventory-sync';

describe('comodato-inventory-sync', () => {
  it('sincroniza comodatoMonthsElapsed com total de parcelas PAGA nos S/Ns ativos', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 2 });
    const tx = {
      comodatoInstallment: { count: vi.fn().mockResolvedValue(3) },
      comodatoChargeInventory: { findMany: vi.fn().mockResolvedValue([{ inventoryId: 'inv-1' }, { inventoryId: 'inv-2' }]) },
      equipmentInventory: { updateMany },
    } as unknown as Prisma.TransactionClient;

    const paid = await syncComodatoElapsedOnInventory(tx, 'charge-1');
    expect(paid).toBe(3);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['inv-1', 'inv-2'] } },
      data: { comodatoMonthsElapsed: 3 },
    });
  });

  it('transfere vínculo ACTIVE de comodato para o novo S/N durante troca por RMA', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const updateManyLinks = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      comodatoInstallment: { count: vi.fn().mockResolvedValue(1) },
      comodatoChargeInventory: {
        upsert,
        findMany: vi.fn().mockResolvedValue([{ id: 'link-1', comodatoChargeId: 'charge-1', inventoryId: 'inv-old' }]),
        updateMany: updateManyLinks,
      },
      equipmentInventory: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    } as unknown as Prisma.TransactionClient;

    await transferComodatoLinksOnRma(tx, { oldInventoryId: 'inv-old', newInventoryId: 'inv-new', now: new Date('2026-05-01T00:00:00Z') });
    expect(updateManyLinks).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'REPLACED_RMA' }) }));
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});
