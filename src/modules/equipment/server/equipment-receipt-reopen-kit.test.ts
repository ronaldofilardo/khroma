import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import { reopenEscalatedOriginsOnReceipt } from './equipment-receipt-reopen-service';

describe('reopenEscalatedOriginsOnReceipt (agregacao de kit)', () => {
  it('agrega seriais de remessa anterior e atual ao reabrir kit completo', async () => {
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
            { id: 'sup-totem', status: 'ATENDIDO', fulfillments: [{ inventory: { serialNumber: 'TOT-01', status: 'ESTOQUE_GESTOR' } }] },
            { id: 'sup-cam', status: 'ATENDIDO', fulfillments: [{ inventory: { serialNumber: 'CAM-01', status: 'ESTOQUE_GESTOR' } }] },
          ],
        },
      },
    ]);
    const tx = { equipmentRequest: { findMany, updateMany } } as unknown as Prisma.TransactionClient;

    const result = await reopenEscalatedOriginsOnReceipt(tx, new Map([['sup-cam', ['CAM-01', 'CAM-02']]]), 'user-gestor');
    expect(result).toHaveLength(1);
    expect(result[0]?.receivedSerials).toEqual(expect.arrayContaining(['TOT-01', 'CAM-01', 'CAM-02']));
    expect(result[0]?.receivedSerials).toHaveLength(3);
  });
});
