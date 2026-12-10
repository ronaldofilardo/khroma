import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { finalizeKitDispatchPostHook } from './equipment-kit-post-hook';

const emitComodatoMock = vi.fn().mockResolvedValue('chg-1');

vi.mock('./equipment-comodato-dispatch', () => ({
  emitGestorComodatoIfApplicable: (...args: unknown[]) => emitComodatoMock(...args),
}));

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
  it('emite comodato com a quantidade integral do pedido de kit e vincula dispatchDocumentId', async () => {
    const mockTx = {
      equipmentRequestFulfillment: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      equipmentRequest: { update: vi.fn().mockResolvedValue({}) },
    } as never;

    await finalizeKitDispatchPostHook(mockTx, gestorSession, {
      parent: { id: 'inv-1', serialNumber: 'TOT-01', productId: 'prod-totem' },
      componentCount: 2,
      integratorOrgId: 'org-int-1',
      dispatchDocumentId: 'doc-nf-1',
      pendingRequest: { id: 'req-kit-2', quantity: 2, remaining: 2, responseNotes: null },
    });

    expect(emitComodatoMock).toHaveBeenCalledWith(
      mockTx,
      expect.objectContaining({
        equipmentRequestId: 'req-kit-2',
        dispatchDocumentId: 'doc-nf-1',
        quantity: 2,
      }),
    );
  });
});
