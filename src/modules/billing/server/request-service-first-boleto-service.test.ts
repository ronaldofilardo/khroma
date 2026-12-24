import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  contractItem: { findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn() },
  consumerAccount: { findFirst: vi.fn() },
  charge: { findMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  emitCharge: vi.fn(),
  loadServiceOnly: vi.fn(),
  pickUnbilled: vi.fn(),
  collectBilled: vi.fn(),
  lockAccount: vi.fn(),
  reconcileCrm: vi.fn(),
  assertEnable: vi.fn(),
  assertTransition: vi.fn(),
  notifyRequested: vi.fn(),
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
vi.mock('./integrator-scope', () => ({ assertIntegratorScope: vi.fn() }));
vi.mock('./consumer-charge-emission-service', () => ({ emitConsumerCharge: mocks.emitCharge }));
vi.mock('./activation-charge-recompose', () => ({
  loadServiceOnlyAccount: mocks.loadServiceOnly,
  pickUnbilledAccount: mocks.pickUnbilled,
}));
vi.mock('./activation-draft-sync', () => ({ collectBilledSets: mocks.collectBilled }));
vi.mock('@/modules/contracts/server/consumer-crm-service', () => ({
  CRM_APP_SERVICE_CODE: 'CRM_APP_BASIC',
  lockConsumerAccount: mocks.lockAccount,
  reconcileConsumerAccountCrmService: mocks.reconcileCrm,
}));
vi.mock('@/modules/billing/domain/activation-status-rules', () => ({
  assertCanTransitionActivation: mocks.assertTransition,
}));
vi.mock('@/modules/contracts/server/contract-item-enable-validation', () => ({
  assertAssetCanBeEnabled: mocks.assertEnable,
}));
vi.mock('./billing-activation-notifications', () => ({
  notifyFirstLicenseBoletoRequested: mocks.notifyRequested,
}));

import { requestServiceFirstBoleto } from './request-service-first-boleto-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-1',
  organizationId: 'org-1',
  email: 'int@khroma.local',
  role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const accountUuid = '11111111-1111-4111-8111-111111111111';
const itemUuid = '22222222-2222-4222-8222-222222222222';

describe('requestServiceFirstBoleto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.consumerAccount.findFirst.mockResolvedValue({ id: accountUuid });
    mockTx.contractItem.findMany.mockResolvedValue([{ id: itemUuid, activationStatus: 'INATIVO' }]);
    mockTx.charge.findMany.mockResolvedValue([]);
    mocks.loadServiceOnly.mockResolvedValue({ id: accountUuid });
    mocks.collectBilled.mockResolvedValue({ billedSet: new Set() });
    mocks.pickUnbilled.mockReturnValue({ id: accountUuid });
    mocks.emitCharge.mockResolvedValue({ id: 'chg-1', totalAmount: 99.9 });
  });

  it('valida payload ausente ou inválido', async () => {
    await expect(requestServiceFirstBoleto(session, {})).rejects.toThrow(ValidationError);
    await expect(requestServiceFirstBoleto(session, { consumerAccountId: 'bad' })).rejects.toThrow(ValidationError);
  });

  it('lança NotFoundError quando referência ou conta não existe', async () => {
    mockTx.contractItem.findFirst.mockResolvedValue(null);
    await expect(requestServiceFirstBoleto(session, { contractItemIds: [itemUuid] })).rejects.toThrow(NotFoundError);

    mockTx.consumerAccount.findFirst.mockResolvedValue(null);
    await expect(requestServiceFirstBoleto(session, { consumerAccountId: accountUuid })).rejects.toThrow(NotFoundError);
  });

  it('lança ConflictError sem candidatos, sem preço vigente ou se já faturado', async () => {
    mockTx.contractItem.findMany.mockResolvedValueOnce([]);
    await expect(requestServiceFirstBoleto(session, { consumerAccountId: accountUuid })).rejects.toThrow(ConflictError);

    mocks.loadServiceOnly.mockResolvedValueOnce(null);
    await expect(requestServiceFirstBoleto(session, { consumerAccountId: accountUuid })).rejects.toThrow(ConflictError);

    mocks.pickUnbilled.mockReturnValueOnce(null);
    await expect(requestServiceFirstBoleto(session, { consumerAccountId: accountUuid })).rejects.toThrow(ConflictError);
  });

  it('emite boleto da 1ª licença, audita e notifica', async () => {
    const result = await requestServiceFirstBoleto(session, { consumerAccountId: accountUuid });
    expect(result).toEqual({ chargeId: 'chg-1', serviceCount: 1, totalAmount: 99.9 });
    expect(mockTx.contractItem.update).toHaveBeenCalledTimes(1);
    expect(mocks.recordAudit).toHaveBeenCalledTimes(1);
    expect(mocks.notifyRequested).toHaveBeenCalledTimes(1);
  });
});
