import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { listOutboxEvents, listXeqmateOutboxSignals } from './outbox-service';

const { outboxTx } = vi.hoisted(() => ({
  outboxTx: { outboxEvent: { findMany: vi.fn() } },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: typeof outboxTx) => unknown) => cb(outboxTx)),
}));

const SUPPORT_SESSION: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'org-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('outbox-service', () => {
  it('lista eventos gerais e sinais XEQMATE para SUPORTE', async () => {
    outboxTx.outboxEvent.findMany.mockResolvedValueOnce([{ id: 'e-1' }]).mockResolvedValueOnce([{ id: 'e-2' }]);
    expect(await listOutboxEvents(SUPPORT_SESSION)).toEqual([{ id: 'e-1' }]);
    expect(await listXeqmateOutboxSignals(SUPPORT_SESSION)).toEqual([{ id: 'e-2' }]);
  });

  it('recusa perfil sem permissão outbox:read', async () => {
    const gestorSession: Session = { ...SUPPORT_SESSION, role: 'GESTOR', scope: 'GESTOR' };
    await expect(listOutboxEvents(gestorSession)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(listXeqmateOutboxSignals(gestorSession)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
