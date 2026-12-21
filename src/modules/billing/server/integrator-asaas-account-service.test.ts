import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError, ValidationError } from '@/server/errors';
import { AsaasApiError } from './integrator-asaas-http';

const txMock = {
  organization: { findFirst: vi.fn() },
  integratorAsaasAccount: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn() },
  integratorAsaasCustomer: { deleteMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

const accountClientMocks = vi.hoisted(() => ({
  getMyAccount: vi.fn(),
  listWebhooks: vi.fn(),
  createWebhook: vi.fn(),
  updateWebhook: vi.fn(),
  deleteWebhook: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));
vi.mock('@/lib/encrypt', () => ({
  encryptField: vi.fn((plain: string) => `enc:${plain}`),
  decryptField: vi.fn((stored: string) => stored.replace(/^enc:/, '')),
}));
vi.mock('./integrator-asaas-account-client', () => ({
  INTEGRATOR_ASAAS_WEBHOOK_EVENTS: ['PAYMENT_RECEIVED', 'PAYMENT_CONFIRMED'],
  ...accountClientMocks,
}));

import { connectIntegratorAsaasAccount, disconnectIntegratorAsaasAccount } from './integrator-asaas-account-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_ORG = '99999999-9999-4999-8999-999999999999';

const intSession: Session = {
  sessionId: 's1', userId: 'u1', organizationId: ORG_ID, role: 'INTEGRADOR', scope: 'INTEGRADOR',
  email: 'int@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};
const supportSession: Session = { ...intSession, role: 'SUPORTE', scope: 'SUPORTE' };

describe('integrator-asaas-account-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.APP_URL = 'https://app.khroma.test';
    txMock.organization.findFirst.mockResolvedValue({ id: ORG_ID, name: 'Integrador Alpha', paymentFlow: 'DIRETO', usesAsaas: true });
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue(null);
    accountClientMocks.getMyAccount.mockResolvedValue({ email: 'alpha@test.com', status: 'APPROVED' });
    accountClientMocks.listWebhooks.mockResolvedValue([]);
    accountClientMocks.createWebhook.mockResolvedValue({ id: 'wh_1' });
    txMock.integratorAsaasAccount.upsert.mockResolvedValue({
      id: 'acc_1', status: 'CONNECTED', environment: 'PRODUCTION', apiKeyLast4: '1234',
      lastValidatedAt: new Date('2026-12-20T10:00:00Z'), lastTestConfirmedAt: null, lastSyncAt: null,
    });
  });

  it('conecta chave válida, cria webhook e retorna apenas apiKeyLast4', async () => {
    const summary = await connectIntegratorAsaasAccount(intSession, { apiKey: '$aact_valid_key_1234' });
    expect(summary.status).toBe('CONNECTED');
    expect(summary.apiKeyLast4).toBe('1234');
    expect(summary.webhookConfigured).toBe(true);
    expect(accountClientMocks.createWebhook).toHaveBeenCalledTimes(1);
    expect(txMock.integratorAsaasCustomer.deleteMany).toHaveBeenCalledWith({ where: { organizationId: ORG_ID } });
  });

  it('bloqueia ativação de SANDBOX para não-SUPORTE', async () => {
    await expect(
      connectIntegratorAsaasAccount(intSession, { apiKey: '$aact_valid_key_1234', environment: 'SANDBOX' }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('permite SANDBOX para SUPORTE e bloqueia anti-IDOR do INTEGRADOR', async () => {
    await expect(
      connectIntegratorAsaasAccount(intSession, { apiKey: '$aact_valid_key_1234', integratorOrganizationId: OTHER_ORG }),
    ).rejects.toThrow(ForbiddenError);

    const summary = await connectIntegratorAsaasAccount(supportSession, {
      apiKey: '$aact_valid_key_1234', integratorOrganizationId: ORG_ID, environment: 'SANDBOX',
    });
    expect(summary.status).toBe('CONNECTED');
  });

  it('salva INVALID_KEY quando Asaas retorna 401', async () => {
    accountClientMocks.getMyAccount.mockRejectedValue(new AsaasApiError('Inválida', 401, false));
    await expect(connectIntegratorAsaasAccount(intSession, { apiKey: '$aact_bad_key_1234' })).rejects.toThrow(ValidationError);
    expect(txMock.integratorAsaasAccount.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: expect.objectContaining({ status: 'INVALID_KEY' }) }),
    );
  });

  it('salva ACCOUNT_PENDING quando conta Asaas está em análise', async () => {
    accountClientMocks.getMyAccount.mockResolvedValue({ status: 'AWAITING_APPROVAL' });
    await expect(connectIntegratorAsaasAccount(intSession, { apiKey: '$aact_pending_1234' })).rejects.toThrow(ValidationError);
    expect(txMock.integratorAsaasAccount.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: expect.objectContaining({ status: 'ACCOUNT_PENDING' }) }),
    );
  });

  it('desconecta com deleteWebhook best-effort mesmo se Asaas falhar', async () => {
    txMock.integratorAsaasAccount.findUnique.mockResolvedValue({
      id: 'acc_1', environment: 'PRODUCTION', webhookId: 'wh_1', apiKeyEncrypted: 'enc:key', status: 'CONNECTED',
    });
    accountClientMocks.deleteWebhook.mockRejectedValue(new AsaasApiError('Gone', 404, false));
    await disconnectIntegratorAsaasAccount(intSession);
    expect(txMock.integratorAsaasCustomer.deleteMany).toHaveBeenCalledWith({ where: { organizationId: ORG_ID } });
    expect(txMock.integratorAsaasAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'DISCONNECTED', apiKeyEncrypted: null }) }),
    );
  });
});
