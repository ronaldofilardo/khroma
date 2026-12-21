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

  it('nao reabre kit quando outro escalonamento ainda esta pendente', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'sup-totem',
        requestCode: 'PED-SUP-1',
        originRequest: {
          id: 'kit-1',
          requestCode: 'PED-KIT-1',
          status: 'ENCAMINHADO_SUPORTE',
          isKit: true,
          requesterOrg: { name: 'Integrador Alpha' },
          product: { name: 'Totem Pro' },
          escalatedRequests: [
            { id: 'sup-totem', status: 'ATENDIDO', fulfillments: [{ inventory: { status: 'ESTOQUE_GESTOR' } }] },
            { id: 'sup-cam', status: 'PENDENTE', fulfillments: [] },
          ],
        },
      },
    ]);
    const tx = { equipmentRequest: { findMany, updateMany } } as unknown as Prisma.TransactionClient;
    const result = await reopenEscalatedOriginsOnReceipt(tx, new Map([['sup-totem', ['SN-01']]]), 'user-gestor');
    expect(result).toEqual([]);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('reabre kit quando todos os escalonamentos foram recebidos', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'sup-cam',
        requestCode: 'PED-SUP-2',
        originRequest: {
          id: 'kit-1',
          requestCode: 'PED-KIT-1',
          status: 'ENCAMINHADO_SUPORTE',
          isKit: true,
          requesterOrg: { name: 'Integrador Alpha' },
          product: { name: 'Totem Pro' },
          escalatedRequests: [
            { id: 'sup-totem', status: 'ATENDIDO', fulfillments: [{ inventory: { status: 'ESTOQUE_GESTOR' } }] },
            { id: 'sup-cam', status: 'ATENDIDO', fulfillments: [{ inventory: { status: 'ESTOQUE_GESTOR' } }] },
          ],
        },
      },
    ]);
    const tx = { equipmentRequest: { findMany, updateMany } } as unknown as Prisma.TransactionClient;
    const result = await reopenEscalatedOriginsOnReceipt(tx, new Map([['sup-cam', ['CAM-01']]]), 'user-gestor');
    expect(result).toHaveLength(1);
    expect(updateMany).toHaveBeenCalled();
  });
});
