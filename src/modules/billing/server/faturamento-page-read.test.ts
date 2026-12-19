import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _permission: string, callback: (tx: unknown) => Promise<unknown>) => callback({}),
  ),
  assertAuthorized: vi.fn(),
  queryFaturamentoPanelTx: vi.fn().mockResolvedValue({ scope: 'SUPORTE' }),
  queryScopedComodatoChargesTx: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));
vi.mock('@/server/authorize', () => ({ assertAuthorized: mocks.assertAuthorized }));
vi.mock('./faturamento-panel-read-service', () => ({
  queryFaturamentoPanelTx: mocks.queryFaturamentoPanelTx,
}));
vi.mock('./comodato-admin-read', () => ({
  queryScopedComodatoChargesTx: mocks.queryScopedComodatoChargesTx,
}));

import { loadFaturamentoPageData } from './faturamento-page-read';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'user@khroma.test',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('loadFaturamentoPageData', () => {
  it('valida todas as permissões de SUPORTE e executa em 1 única transação', async () => {
    const loadExtras = vi.fn().mockResolvedValue({ ok: true });

    const result = await loadFaturamentoPageData(buildSession('SUPORTE'), {}, loadExtras);

    expect(mocks.executeTenantTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'billing:read');
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'closing:generate');
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'closing:dispute:resolve');
    expect(loadExtras).toHaveBeenCalledTimes(1);
    expect(result.suporteHub).toEqual({ ok: true });
  });

  it('não executa extras de suporte para INTEGRADOR e usa 1 transação', async () => {
    const loadExtras = vi.fn();

    const result = await loadFaturamentoPageData(buildSession('INTEGRADOR'), {}, loadExtras);

    expect(mocks.executeTenantTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'billing:read');
    expect(loadExtras).not.toHaveBeenCalled();
    expect(result.suporteHub).toBeNull();
  });
});
