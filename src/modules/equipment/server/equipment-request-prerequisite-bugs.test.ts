import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Session } from '@/server/session';
import { reopenOriginIfNoPendingSiblings } from './equipment-request-reopen-guard';
import { validateAndLoadGestorDispatch } from './equipment-gestor-request-fulfill';
import { reserveInventoriesForOriginRequest } from './equipment-receipt-reserve';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-g',
    userId: 'user-g',
    organizationId: 'org-g',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('Prerequisite demand bugs (F40)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('nao reabre pedido original de kit quando ainda ha irmao pendente', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'orig-1',
          status: 'ENCAMINHADO_SUPORTE',
          escalatedRequests: [
            { status: 'CANCELADO', fulfillments: [] },
            { status: 'PENDENTE', fulfillments: [] },
          ],
        }),
        updateMany,
      },
    };

    const result = await reopenOriginIfNoPendingSiblings(
      tx as never, 'orig-1', 'REQ-10', 'cancelada', 'user-g',
    );

    expect(result.reopened).toBe(false);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('reabre pedido original quando todos os irmaos foram recusados ou cancelados', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'orig-1',
          status: 'ENCAMINHADO_SUPORTE',
          escalatedRequests: [
            { status: 'CANCELADO', fulfillments: [] },
            { status: 'RECUSADO', fulfillments: [] },
          ],
        }),
        updateMany,
      },
    };

    const result = await reopenOriginIfNoPendingSiblings(
      tx as never, 'orig-1', 'REQ-10', 'recusada', 'user-g',
    );

    expect(result.reopened).toBe(true);
    expect(updateMany).toHaveBeenCalledTimes(1);
  });

  it('reserva seriais recebidos no Gestor para o originRequestId', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 2 });
    const tx = { equipmentInventory: { updateMany } };

    await reserveInventoriesForOriginRequest(tx as never, 'orig-9', ['inv-1', 'inv-2'], 'user-g');

    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['inv-1', 'inv-2'] }, status: 'ESTOQUE_GESTOR' },
      data: { reservedForRequestId: 'orig-9', updatedBy: 'user-g' },
    });
  });

  it('bloqueia despacho do Gestor quando serial esta reservado para outro pedido', async () => {
    const tx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-outro', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-g',
          requesterOrgId: 'org-i', productId: 'prod-1', quantity: 1, isKit: false,
          status: 'PENDENTE', responseNotes: null, deletedAt: null, _count: { fulfillments: 0 },
        }),
      },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'inv-1', serialNumber: 'SN-RES-1', productId: 'prod-1', reservedForRequestId: 'orig-9' },
        ]),
      },
    };

    await expect(
      validateAndLoadGestorDispatch(tx as never, buildGestorSession(), {
        serialNumbers: ['SN-RES-1'], integratorOrgId: 'org-i', requestId: 'req-outro',
      }),
    ).rejects.toThrow('reservado para outro pedido escalado');
  });
});
