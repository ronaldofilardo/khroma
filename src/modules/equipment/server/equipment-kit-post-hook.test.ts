import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { finalizeKitDispatchPostHook } from './equipment-kit-post-hook';

const gestorSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-gestor',
  organizationId: 'org-gestor-1',
  role: 'GESTOR',
  scope: 'GESTOR',
  email: 'gestor@khroma.com',
  expiresAt: new Date(Date.now() + 3600000),
};

describe('finalizeKitDispatchPostHook', () => {
  it('registra atendimento e atualiza pedido de kit sem emitir comodato antecipado', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 1 });
    const update = vi.fn().mockResolvedValue({});
    const mockTx = {
      equipmentRequestFulfillment: { createMany },
      equipmentRequest: { update },
    } as never;

    await finalizeKitDispatchPostHook(mockTx, gestorSession, {
      parent: { id: 'inv-1', serialNumber: 'TOT-01', productId: 'prod-totem' },
      componentCount: 2,
      pendingRequest: { id: 'req-kit-2', quantity: 2, remaining: 2, responseNotes: null },
    });

    expect(createMany).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'req-kit-2' } }));
  });
});
