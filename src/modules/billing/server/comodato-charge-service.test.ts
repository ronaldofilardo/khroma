import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import { emitComodatoChargeInTx } from './comodato-charge-service';

function makeComodatoTx() {
  return {
    comodatoCharge: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'com-1' }),
    },
    product: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'prod-1',
        isHardware: true,
        equipmentPrice: 1200,
        comodatoMonths: 12,
      }),
    },
    organization: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'org-int',
        isDistributor: false,
        managerId: 'org-mgr',
      }),
    },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
}

describe('comodato-charge-service', () => {
  it('emite ComodatoCharge com N parcelas Asaas simuladas e registra auditoria', async () => {
    const tx = makeComodatoTx();
    const id = await emitComodatoChargeInTx(tx as unknown as Prisma.TransactionClient, {
      payerOrgId: 'org-int',
      equipmentRequestId: 'req-1',
      productId: 'prod-1',
      quantity: 2,
      actorId: 'user-sup',
      now: new Date('2026-12-01T00:00:00.000Z'),
    });

    expect(id).toBe('com-1');
    expect(tx.comodatoCharge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          totalAmount: 2400,
          installmentsCount: 12,
          channel: 'ASAAS',
          installments: {
            create: expect.arrayContaining([
              expect.objectContaining({ installmentNumber: 1, amount: 200 }),
              expect.objectContaining({ installmentNumber: 12, amount: 200 }),
            ]),
          },
        }),
      }),
    );
  });

  it('garante idempotência retornando comodato existente para o mesmo equipmentRequestId', async () => {
    const tx = makeComodatoTx();
    tx.comodatoCharge.findFirst.mockResolvedValue({ id: 'com-existing' });

    const id = await emitComodatoChargeInTx(tx as unknown as Prisma.TransactionClient, {
      payerOrgId: 'org-int',
      equipmentRequestId: 'req-1',
      productId: 'prod-1',
      quantity: 1,
      actorId: 'user-sup',
    });

    expect(id).toBe('com-existing');
    expect(tx.comodatoCharge.create).not.toHaveBeenCalled();
  });

  it('recusa cobrar organização distribuidora (trava M5)', async () => {
    const tx = makeComodatoTx();
    tx.organization.findUnique.mockResolvedValue({
      id: 'org-gestor',
      isDistributor: true,
      managerId: null,
    });

    await expect(
      emitComodatoChargeInTx(tx as unknown as Prisma.TransactionClient, {
        payerOrgId: 'org-gestor',
        productId: 'prod-1',
        quantity: 1,
        actorId: 'user-sup',
      }),
    ).rejects.toThrow('integradoras');
  });
});
