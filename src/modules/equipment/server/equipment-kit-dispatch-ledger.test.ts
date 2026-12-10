import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { recordKitDispatchAndHook } from './equipment-kit-dispatch-ledger';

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

describe('recordKitDispatchAndHook', () => {
  it('cria documento de NF e propaga dispatchDocumentId para movimentos e comodato', async () => {
    const createDoc = vi.fn().mockResolvedValue({ id: 'doc-nf-999' });
    const createMovements = vi.fn().mockResolvedValue({ count: 2 });
    const mockTx = {
      equipmentDispatchDocument: { findFirst: vi.fn().mockResolvedValue(null), create: createDoc },
      equipmentMovement: { createMany: createMovements },
    } as never;

    const docId = await recordKitDispatchAndHook(mockTx, gestorSession, {
      parent: { id: 'inv-p', serialNumber: 'TOT-1', productId: 'prod-1', distributorOrgId: 'org-gestor-1' },
      componentIds: ['inv-c1'],
      integratorOrgId: 'org-int-1',
      transportInvoiceNumber: 'NF-999',
      pendingRequest: null,
    });

    expect(docId).toBe('doc-nf-999');
    expect(createDoc).toHaveBeenCalledTimes(1);
    expect(createMovements).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ inventoryId: 'inv-p', dispatchDocumentId: 'doc-nf-999' }),
        expect.objectContaining({ inventoryId: 'inv-c1', dispatchDocumentId: 'doc-nf-999' }),
      ]),
    });
    expect(emitComodatoMock).toHaveBeenCalledWith(mockTx, expect.objectContaining({ dispatchDocumentId: 'doc-nf-999' }));
  });
});
