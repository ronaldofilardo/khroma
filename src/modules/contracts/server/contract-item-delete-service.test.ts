import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  contractItem: { findFirst: vi.fn(), count: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  equipmentKit: { updateMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  lockAccount: vi.fn(),
  reconcileCrm: vi.fn(),
  releaseInventory: vi.fn(),
  unlockTerms: vi.fn(),
  reconcileRequests: vi.fn(),
  assertRemovable: vi.fn(),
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
vi.mock('./consumer-crm-service', () => ({
  CRM_APP_SERVICE_CODE: 'KMC-0101',
  lockConsumerAccount: mocks.lockAccount,
  reconcileConsumerAccountCrmService: mocks.reconcileCrm,
}));
vi.mock('./contract-inventory-sync', () => ({ releaseInventoryToConsigned: mocks.releaseInventory }));
vi.mock('@/modules/billing/server/integrator-account-terms-service', () => ({
  unlockCommercialTermsIfAccountEmpty: mocks.unlockTerms,
}));
vi.mock('./contract-item-request-guard', () => ({ reconcileOpenRequestsOnAssetRemoval: mocks.reconcileRequests }));
vi.mock('./contract-item-delete-guard', () => ({ assertAssetRemovable: mocks.assertRemovable }));

import { deleteContractItem } from './contract-item-delete-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 'i@khroma.local', role: 'INTEGRADOR', scope: 'INTEGRADOR',
};
const itemId = '11111111-1111-4111-8111-111111111111';

describe('deleteContractItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.contractItem.count.mockResolvedValue(0);
    mockTx.contractItem.update.mockResolvedValue({});
    mockTx.contractItem.updateMany.mockResolvedValue({});
    mockTx.equipmentKit.updateMany.mockResolvedValue({});
  });

  it('valida payload e ativo inexistente', async () => {
    await expect(deleteContractItem(session, { itemId: 'bad' })).rejects.toThrow(ValidationError);
    mockTx.contractItem.findFirst.mockResolvedValueOnce(null);
    await expect(deleteContractItem(session, { itemId })).rejects.toThrow(NotFoundError);
  });

  it('bloqueia licença CRM e ativo com histórico de substituição', async () => {
    mockTx.contractItem.findFirst.mockResolvedValueOnce({
      id: itemId, consumerAccountId: 'acc-1', product: { code: 'KMC-0101' }, replacedByItemId: null, replacedFromItem: null,
    });
    await expect(deleteContractItem(session, { itemId })).rejects.toThrow(ValidationError);

    mockTx.contractItem.findFirst.mockResolvedValueOnce({
      id: itemId, consumerAccountId: 'acc-1', product: { code: 'CAM' }, replacedByItemId: 'item-2', replacedFromItem: null,
    });
    await expect(deleteContractItem(session, { itemId })).rejects.toThrow(ConflictError);
  });

  it('remove ativo com serviços filhos, devolve S/N e arquiva kit vazio', async () => {
    mockTx.contractItem.findFirst.mockResolvedValueOnce({
      id: itemId, consumerAccountId: 'acc-1', productId: 'p-1', product: { code: 'CAM' },
      consumerAccount: { id: 'acc-1', name: 'Cliente' }, description: 'Cam', serialNumber: 'SN-1',
      status: 'DESLIGADO', equipmentKitId: 'kit-1', childServices: [{ id: 'c-1' }],
      replacedByItemId: null, replacedFromItem: null,
    });
    const res = await deleteContractItem(session, { itemId });
    expect(res).toEqual({ id: itemId, removedChildCount: 1 });
    expect(mockTx.contractItem.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.releaseInventory).toHaveBeenCalledTimes(1);
    expect(mockTx.equipmentKit.updateMany).toHaveBeenCalledTimes(1);
  });

  it('mantém kit quando ainda restam itens ativos e omite release sem serial', async () => {
    mockTx.contractItem.count.mockResolvedValueOnce(2);
    mockTx.contractItem.findFirst.mockResolvedValueOnce({
      id: itemId, consumerAccountId: 'acc-1', productId: null, product: null,
      consumerAccount: { id: 'acc-1', name: 'Cliente' }, description: 'Terceiro', serialNumber: null,
      status: 'DESLIGADO', equipmentKitId: 'kit-1', childServices: [],
      replacedByItemId: null, replacedFromItem: null,
    });
    await deleteContractItem(session, { itemId });
    expect(mocks.releaseInventory).not.toHaveBeenCalled();
    expect(mockTx.equipmentKit.updateMany).not.toHaveBeenCalled();
  });
});
