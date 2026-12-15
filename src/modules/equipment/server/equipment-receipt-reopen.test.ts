import { describe, it, expect, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import { reopenEscalatedOriginsOnReceipt } from './equipment-receipt-reopen-service';

describe('reopenEscalatedOriginsOnReceipt', () => {
  it('reabre pedido original ENCAMINHADO_SUPORTE para PENDENTE no recebimento fisico', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'req-sup-1',
        requestCode: 'PED-SUP-1',
        originRequest: {
          id: 'req-orig-1',
          requestCode: 'PED-INT-1',
          status: 'ENCAMINHADO_SUPORTE',
          requesterOrg: { name: 'Integrador Alpha' },
          product: { name: 'Totem Pro' },
        },
      },
    ]);
    const tx = { equipmentRequest: { findMany, updateMany } } as unknown as Prisma.TransactionClient;

    const result = await reopenEscalatedOriginsOnReceipt(
      tx,
      new Map([['req-sup-1', ['SN-01']]]),
      'user-gestor',
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'req-orig-1',
      requestCode: 'PED-INT-1',
      integratorName: 'Integrador Alpha',
      productName: 'Totem Pro',
      receivedSerials: ['SN-01'],
    });
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req-orig-1', status: 'ENCAMINHADO_SUPORTE' },
        data: expect.objectContaining({ status: 'PENDENTE', resolvedAt: null }),
      }),
    );
  });

  it('retorna lista vazia quando nao ha pedidos de suporte vinculados', async () => {
    const tx = { equipmentRequest: { findMany: vi.fn(), updateMany: vi.fn() } } as unknown as Prisma.TransactionClient;
    const result = await reopenEscalatedOriginsOnReceipt(tx, new Map(), 'user-gestor');
    expect(result).toEqual([]);
  });
});
