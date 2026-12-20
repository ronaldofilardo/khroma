import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';

const txMock = vi.hoisted(() => ({ asaasEvent: { findMany: vi.fn() } }));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback) => callback(txMock)),
}));

import { listAsaasEvents, normalizeOutcomeFilter } from './asaas-events-read-service';

function makeSession(role: Session['role']): Session {
  return {
    sessionId: 's-1', userId: 'u-1', organizationId: 'org-1',
    role, scope: scopeFromRole(role), email: 'user@khroma.app',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  };
}

describe('asaas-events-read-service', () => {
  beforeEach(() => vi.clearAllMocks());

  it('normaliza filtros desconhecidos para ALL', () => {
    expect(normalizeOutcomeFilter('AMOUNT_MISMATCH')).toBe('AMOUNT_MISMATCH');
    expect(normalizeOutcomeFilter('INVALIDO')).toBe('ALL');
    expect(normalizeOutcomeFilter(undefined)).toBe('ALL');
  });

  it('bloqueia acesso de papel que não é SUPORTE', async () => {
    await expect(listAsaasEvents(makeSession('INTEGRADOR'))).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(txMock.asaasEvent.findMany).not.toHaveBeenCalled();
  });

  it('filtra por outcome quando SUPORTE informa filtro específico', async () => {
    txMock.asaasEvent.findMany.mockResolvedValue([]);
    await listAsaasEvents(makeSession('SUPORTE'), 'AMOUNT_MISMATCH');
    expect(txMock.asaasEvent.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { outcome: 'AMOUNT_MISMATCH' }, take: 100 }),
    );
  });
});
