import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import {
  activateComodatoLinksOnDispatch,
  syncComodatoElapsedOnInventory,
  transferComodatoLinksOnRma,
} from './comodato-inventory-sync';
import { reserveComodatoSerialsInTx } from './comodato-serial-reservation-service';

describe('comodato-inventory-sync & pre-reserva S/N', () => {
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

  it('promove S/Ns para ACTIVE no despacho e transfere vínculo no RMA', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const updateManyLinks = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      comodatoCharge: { findFirst: vi.fn().mockResolvedValue({ id: 'charge-1' }) },
      comodatoInstallment: { count: vi.fn().mockResolvedValue(1) },
      comodatoChargeInventory: {
        upsert,
        findMany: vi.fn().mockResolvedValue([{ id: 'link-1', comodatoChargeId: 'charge-1', inventoryId: 'inv-old' }]),
        updateMany: updateManyLinks,
      },
      equipmentInventory: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    } as unknown as Prisma.TransactionClient;

    await activateComodatoLinksOnDispatch(tx, { requestId: 'req-1', inventoryIds: ['inv-old'] });
    expect(upsert).toHaveBeenCalledTimes(1);

    await transferComodatoLinksOnRma(tx, { oldInventoryId: 'inv-old', newInventoryId: 'inv-new', now: new Date('2026-05-01T00:00:00Z') });
    expect(updateManyLinks).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'REPLACED_RMA' }) }));
    expect(upsert).toHaveBeenCalledTimes(2);
  });

  it('bloqueia pré-reserva de S/N já reservado em outro comodato', async () => {
    const tx = {
      equipmentInventory: { findMany: vi.fn().mockResolvedValue([{ id: 'inv-1', serialNumber: 'SN-001' }]) },
      comodatoChargeInventory: {
        findMany: vi.fn().mockResolvedValue([{ inventory: { serialNumber: 'SN-001' } }]),
        upsert: vi.fn(),
      },
    } as unknown as Prisma.TransactionClient;

    await expect(
      reserveComodatoSerialsInTx(tx, {
        comodatoChargeId: 'charge-2', productId: 'prod-1', quantity: 1,
        serialNumbers: ['SN-001'], actorScope: 'SUPORTE', actorOrgId: 'org-sup',
      }),
    ).rejects.toThrow('já reservado ou vinculado');
  });
});
