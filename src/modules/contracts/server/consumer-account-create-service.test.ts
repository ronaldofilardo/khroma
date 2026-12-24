import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';

const mockTx = {
  consumerAccount: { create: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  createInitial: vi.fn(),
  reconcileCrm: vi.fn(),
  convertLead: vi.fn(),
  buildData: vi.fn(),
  recordAudit: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('./integrator-scope-guard', () => ({ assertIntegratorScope: vi.fn() }));
vi.mock('./consumer-account-initial-asset-service', () => ({ createInitialConsumerAsset: mocks.createInitial }));
vi.mock('./consumer-crm-service', () => ({ reconcileConsumerAccountCrmService: mocks.reconcileCrm }));
vi.mock('./consumer-account-lead-convert', () => ({ convertLeadOnAccountCreation: mocks.convertLead }));
vi.mock('./consumer-account-data-builder', () => ({ buildConsumerAccountData: mocks.buildData }));

import { createConsumerAccount } from './consumer-account-create-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-int',
  organizationId: 'org-int',
  email: 'int@khroma.local',
  role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const leadUuid = '11111111-1111-4111-8111-111111111111';

describe('createConsumerAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.buildData.mockReturnValue({ name: 'Cliente A', kind: 'RESIDENCIA', dueDay: 10 });
    mockTx.consumerAccount.create.mockResolvedValue({ id: 'acc-1', name: 'Cliente A', kind: 'RESIDENCIA', dueDay: 10 });
    mocks.createInitial.mockResolvedValue(null);
    mocks.reconcileCrm.mockResolvedValue(undefined);
    mocks.convertLead.mockResolvedValue(undefined);
  });

  it('rejeita entrada inválida pelo schema', async () => {
    await expect(createConsumerAccount(session, { name: '' })).rejects.toThrow(ValidationError);
  });

  it('rejeita dia de vencimento fora da regra de negócio', async () => {
    await expect(
      createConsumerAccount(session, { name: 'Cliente A', kind: 'RESIDENCIA', dueDay: '32' }),
    ).rejects.toThrow(ValidationError);
  });

  it('cria conta simples sem lead e sem ativo inicial', async () => {
    const result = await createConsumerAccount(session, {
      name: 'Cliente A',
      kind: 'RESIDENCIA',
      dueDay: '10',
    });

    expect(result).toEqual({ id: 'acc-1', name: 'Cliente A', kind: 'RESIDENCIA', dueDay: 10 });
    expect(mocks.reconcileCrm).toHaveBeenCalledWith(mockTx, session, 'acc-1');
    expect(mocks.convertLead).not.toHaveBeenCalled();
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      mockTx,
      'user-int',
      'org-int',
      expect.objectContaining({ action: 'CREATE_CONSUMER_ACCOUNT', entityId: 'acc-1' }),
    );
  });

  it('converte lead e mascara documento quando informados', async () => {
    mocks.createInitial.mockResolvedValue({ id: 'item-1' });

    await createConsumerAccount(session, {
      name: 'Cliente B',
      kind: 'RESIDENCIA',
      dueDay: '10',
      document: '52998224725',
      leadId: leadUuid,
    });

    expect(mocks.convertLead).toHaveBeenCalledWith(
      mockTx,
      session,
      expect.objectContaining({
        leadId: leadUuid,
        consumerAccountId: 'acc-1',
        hasInitialProduct: true,
      }),
    );
  });
});
