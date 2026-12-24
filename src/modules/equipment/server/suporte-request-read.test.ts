import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mockTx = {
  equipmentRequest: { findMany: vi.fn() },
  comodatoCharge: { findMany: vi.fn() },
} as unknown as TenantTransaction;

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: TenantTransaction) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { listSuporteDispatchRequests, querySuporteDispatchRequestsTx } from './suporte-request-read';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-1',
  organizationId: 'org-1',
  email: 'sup@khroma.local',
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

describe('suporte-request-read', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna lista vazia sem consultar comodatoCharge quando não há solicitações', async () => {
    vi.mocked(mockTx.equipmentRequest.findMany).mockResolvedValue([]);
    const res = await querySuporteDispatchRequestsTx(mockTx, { page: 0, pageSize: 200 });
    expect(res).toEqual([]);
    expect(mockTx.comodatoCharge.findMany).not.toHaveBeenCalled();
  });

  it('enriquece solicitações com NFs de expedição e resumo de comodato (direto ou origem)', async () => {
    vi.mocked(mockTx.equipmentRequest.findMany)
      .mockResolvedValueOnce([
        {
          id: 'req-1',
          originRequestId: null,
          movements: [{ dispatchDocument: { documentNumber: 'NF-10' } }, { dispatchDocument: null }],
        },
      ] as never)
      .mockResolvedValueOnce([
        {
          id: 'req-2',
          originRequestId: 'orig-2',
          movements: [],
        },
      ] as never);
    vi.mocked(mockTx.comodatoCharge.findMany).mockResolvedValue([
      { equipmentRequestId: 'req-1', status: 'ABERTA', totalAmount: 300, installmentsCount: 6 },
      { equipmentRequestId: 'orig-2', status: 'QUITADA', totalAmount: 150, installmentsCount: 3 },
      { equipmentRequestId: null, status: 'ABERTA', totalAmount: 10, installmentsCount: 1 },
    ] as never);

    const res = await listSuporteDispatchRequests(session);
    expect(res[0]).toMatchObject({ id: 'req-1', dispatchInvoiceNumbers: ['NF-10'], comodatoChargeSummary: { totalAmount: 300 } });
    expect(res[1]).toMatchObject({ id: 'req-2', dispatchInvoiceNumbers: [], comodatoChargeSummary: { totalAmount: 150 } });
  });
});
