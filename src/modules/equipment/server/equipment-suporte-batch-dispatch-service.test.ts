import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { fulfillSuporteRequestsBatch } from './equipment-suporte-batch-dispatch-service';

const mocks = vi.hoisted(() => ({
  fulfillSingle: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({
  assertAuthorized: vi.fn(),
}));

vi.mock('./equipment-suporte-dispatch-service', () => ({
  fulfillSuporteEquipmentRequest: mocks.fulfillSingle,
}));

const suportSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-1',
  organizationId: 'org-suporte',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  email: 'suporte@khroma.test',
  expiresAt: new Date('2026-12-31T23:59:59.000Z'),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('equipment-suporte-batch-dispatch-service', () => {
  it('ordena pedidos por requestId e retorna sucesso parcial quando um pedido falha', async () => {
    mocks.fulfillSingle
      .mockResolvedValueOnce({ count: 1, isPartial: false, remainingQuantity: 0, toStatus: 'EM_TRANSITO_GESTOR' })
      .mockRejectedValueOnce(new Error('Serial indisponível.'));

    const outcome = await fulfillSuporteRequestsBatch(suportSession, [
      { requestId: 'req-2', serialNumbers: ['SN-02'] },
      { requestId: 'req-1', serialNumbers: ['SN-01'] },
    ]);

    expect(mocks.fulfillSingle).toHaveBeenNthCalledWith(1, suportSession, {
      requestId: 'req-1',
      serialNumbers: ['SN-01'],
    });
    expect(mocks.fulfillSingle).toHaveBeenNthCalledWith(2, suportSession, {
      requestId: 'req-2',
      serialNumbers: ['SN-02'],
    });
    expect(outcome.succeeded).toHaveLength(1);
    expect(outcome.succeeded[0]?.requestId).toBe('req-1');
    expect(outcome.failed).toEqual([{ requestId: 'req-2', reason: 'Serial indisponível.' }]);
  });

  it('rejeita lote com serial repetido antes de despachar qualquer pedido', async () => {
    await expect(
      fulfillSuporteRequestsBatch(suportSession, [
        { requestId: 'req-1', serialNumbers: ['SN-DUP'] },
        { requestId: 'req-2', serialNumbers: ['SN-DUP'] },
      ]),
    ).rejects.toThrow('SN-DUP');
    expect(mocks.fulfillSingle).not.toHaveBeenCalled();
  });
});
