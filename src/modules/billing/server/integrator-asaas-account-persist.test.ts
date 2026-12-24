import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mockTx = {
  integratorAsaasAccount: { upsert: vi.fn() },
  integratorAsaasCustomer: { deleteMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  recordAudit: vi.fn(),
  notifyStatus: vi.fn(),
  encryptField: vi.fn((val: string) => `enc:${val}`),
}));

vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/lib/encrypt', () => ({ encryptField: mocks.encryptField }));
vi.mock('./billing-asaas-notifications', () => ({ notifyIntegratorAsaasStatus: mocks.notifyStatus }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import {
  saveAsaasConnectFailure,
  saveAsaasConnectSuccess,
  toAsaasAccountSummary,
} from './integrator-asaas-account-persist';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1',
  organizationId: 'org-1',
  email: 'i@khroma.local',
  role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const now = new Date('2026-12-01T12:00:00.000Z');

describe('integrator-asaas-account-persist', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('converte registro em resumo com datas preenchidas ou nulas', () => {
    expect(
      toAsaasAccountSummary(
        {
          status: 'CONNECTED', environment: 'SANDBOX', apiKeyLast4: '1234',
          webhookId: 'wh-1', webhookTokenEncrypted: 'tok',
          lastValidatedAt: now, lastTestConfirmedAt: now, lastSyncAt: now, lastError: null,
        },
        true,
      ),
    ).toMatchObject({ webhookConfigured: true, lastValidatedAt: now.toISOString(), lastSyncAt: now.toISOString() });

    expect(
      toAsaasAccountSummary(
        {
          status: 'INVALID_KEY', environment: 'PRODUCTION', apiKeyLast4: null,
          webhookId: null, webhookTokenEncrypted: null,
          lastValidatedAt: null, lastTestConfirmedAt: null, lastSyncAt: null, lastError: 'erro',
        },
        false,
      ),
    ).toMatchObject({ webhookConfigured: false, lastValidatedAt: null, lastError: 'erro' });
  });

  it('persiste falha de conexão com fallback de entityId', async () => {
    mockTx.integratorAsaasAccount.upsert.mockResolvedValueOnce(null);
    await saveAsaasConnectFailure({
      session, targetOrgId: 'org-1', environment: 'SANDBOX', webhookSlug: 'slug',
      status: 'INVALID_KEY', message: 'Chave inválida',
    });
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      mockTx, 'u-1', 'org-1', expect.objectContaining({ entityId: 'org-1' }),
    );
    expect(mocks.notifyStatus).toHaveBeenCalledTimes(1);
  });

  it('persiste sucesso de conexão, limpa cache de clientes e retorna resumo', async () => {
    mockTx.integratorAsaasAccount.upsert.mockResolvedValueOnce({
      id: 'acc-1', status: 'CONNECTED', environment: 'SANDBOX', apiKeyLast4: '9999',
      lastValidatedAt: now, lastTestConfirmedAt: null, lastSyncAt: null,
    });
    const res = await saveAsaasConnectSuccess({
      session, targetOrgId: 'org-1', environment: 'SANDBOX', webhookSlug: 'slug',
      apiKey: 'secret', apiKeyLast4: '9999', webhookId: 'wh-1', authToken: 'tok', now,
    });
    expect(res).toMatchObject({ usesAsaas: true, webhookConfigured: true, lastTestConfirmedAt: null });
    expect(mockTx.integratorAsaasCustomer.deleteMany).toHaveBeenCalledTimes(1);
  });
});
