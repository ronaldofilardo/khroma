import { describe, expect, it, vi } from 'vitest';
import { ConflictError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { reconcileOpenRequestsOnAssetRemoval } from './contract-item-request-guard';

const BASE_INPUT = {
  contractItemId: 'asset-1',
  organizationId: 'org-int-1',
  userId: 'user-1',
  now: new Date('2026-12-17T12:00:00Z'),
  cancelReason: 'Cancelado após remoção.',
  actionLabel: 'remover',
};

describe('reconcileOpenRequestsOnAssetRemoval', () => {
  it('não faz nada quando não existem pedidos abertos', async () => {
    const updateMany = vi.fn();
    const tx = { equipmentRequest: { findMany: vi.fn().mockResolvedValue([]), updateMany } } as unknown as TenantTransaction;

    await reconcileOpenRequestsOnAssetRemoval(tx, BASE_INPUT);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('cancela pedidos PENDENTE sem fulfillments', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      equipmentRequest: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'req-1', requestCode: 'REQ-001', status: 'PENDENTE', _count: { fulfillments: 0 } },
        ]),
        updateMany,
      },
    } as unknown as TenantTransaction;

    await reconcileOpenRequestsOnAssetRemoval(tx, BASE_INPUT);

    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['req-1'] }, status: 'PENDENTE' },
      data: expect.objectContaining({ status: 'CANCELADO', responseNotes: BASE_INPUT.cancelReason }),
    });
  });

  it('bloqueia quando pedido já foi encaminhado ao Suporte', async () => {
    const tx = {
      equipmentRequest: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'req-2', requestCode: 'REQ-002', status: 'ENCAMINHADO_SUPORTE', _count: { fulfillments: 0 } },
        ]),
        updateMany: vi.fn(),
      },
    } as unknown as TenantTransaction;

    await expect(reconcileOpenRequestsOnAssetRemoval(tx, BASE_INPUT)).rejects.toThrow(ConflictError);
  });

  it('bloqueia quando pedido PENDENTE já possui fulfillment parcial', async () => {
    const tx = {
      equipmentRequest: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'req-3', requestCode: 'REQ-003', status: 'PENDENTE', _count: { fulfillments: 1 } },
        ]),
        updateMany: vi.fn(),
      },
    } as unknown as TenantTransaction;

    await expect(reconcileOpenRequestsOnAssetRemoval(tx, BASE_INPUT)).rejects.toThrow('REQ-003');
  });
});
