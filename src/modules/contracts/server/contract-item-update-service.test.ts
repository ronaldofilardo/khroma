import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  contractItem: { findFirst: vi.fn(), update: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  swapSerial: vi.fn(),
  syncActivation: vi.fn(),
  reconcileRequests: vi.fn(),
  clearLocation: vi.fn(),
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
  lockConsumerAccount: vi.fn(),
}));
vi.mock('./contract-item-serial-swap', () => ({ swapAssetSerialInventory: mocks.swapSerial }));
vi.mock('./contract-inventory-activation-sync', () => ({ syncInventoryActivationStatus: mocks.syncActivation }));
vi.mock('./contract-item-request-guard', () => ({ reconcileOpenRequestsOnAssetRemoval: mocks.reconcileRequests }));
vi.mock('@/modules/locations/server/location-reset-service', () => ({ clearItemLocationOnSwap: mocks.clearLocation }));

import { updateContractItem } from './contract-item-update-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-1',
  organizationId: 'org-1',
  email: 'int@khroma.local',
  role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const itemId = '11111111-1111-4111-8111-111111111111';

describe('updateContractItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.contractItem.update.mockResolvedValue({ id: itemId, description: 'Camera X', serialNumber: 'SN-2' });
  });

  it('rejeita payload inválido e ativo inexistente', async () => {
    await expect(updateContractItem(session, { itemId: 'bad' })).rejects.toThrow(ValidationError);

    mockTx.contractItem.findFirst.mockResolvedValue(null);
    await expect(updateContractItem(session, { itemId, description: 'Camera X' })).rejects.toThrow(NotFoundError);
  });

  it('bloqueia edição de licença CRM e ativo já substituído', async () => {
    mockTx.contractItem.findFirst.mockResolvedValue({
      id: itemId, replacedByItemId: null, product: { code: 'KMC-0101' },
    });
    await expect(updateContractItem(session, { itemId, description: 'CRM' })).rejects.toThrow(ValidationError);

    mockTx.contractItem.findFirst.mockResolvedValue({
      id: itemId, replacedByItemId: 'item-2', product: { code: 'CAM-1', isHardware: true },
    });
    await expect(updateContractItem(session, { itemId, description: 'CAM' })).rejects.toThrow(ConflictError);
  });

  it('exige S/N para equipamento de terceiro LIGADO', async () => {
    mockTx.contractItem.findFirst.mockResolvedValue({
      id: itemId, description: 'Terceiro', serialNumber: 'SN-1', status: 'LIGADO',
      activationStatus: 'ATIVO', isThirdPartyHardware: true, replacedByItemId: null, product: null,
    });
    await expect(updateContractItem(session, { itemId, description: 'Terceiro', serialNumber: '' })).rejects.toThrow(
      ValidationError,
    );
  });

  it('reconcilia solicitações ao vincular primeiro S/N e sincroniza ativação', async () => {
    mockTx.contractItem.findFirst.mockResolvedValue({
      id: itemId, consumerAccountId: 'acc-1', description: 'CAM', serialNumber: null, status: 'LIGADO',
      activationStatus: 'ATIVO', isThirdPartyHardware: false, replacedByItemId: null,
      product: { id: 'p-1', code: 'CAM-1', name: 'Cam', isHardware: true },
    });

    await updateContractItem(session, { itemId, description: 'Camera X', serialNumber: 'SN-2' });

    expect(mocks.reconcileRequests).toHaveBeenCalledTimes(1);
    expect(mocks.swapSerial).toHaveBeenCalledTimes(1);
    expect(mocks.clearLocation).not.toHaveBeenCalled();
    expect(mocks.syncActivation).toHaveBeenCalledWith(mockTx, 'org-1', 'SN-2', 'ATIVO');
  });

  it('limpa localização ao trocar S/N existente', async () => {
    mockTx.contractItem.findFirst.mockResolvedValue({
      id: itemId, consumerAccountId: 'acc-1', description: 'CAM', serialNumber: 'SN-1', status: 'LIGADO',
      activationStatus: 'INATIVO', isThirdPartyHardware: false, replacedByItemId: null,
      product: { id: 'p-1', code: 'CAM-1', name: 'Cam', isHardware: true },
    });

    await updateContractItem(session, { itemId, description: 'Camera X', serialNumber: 'SN-2' });

    expect(mocks.reconcileRequests).not.toHaveBeenCalled();
    expect(mocks.clearLocation).toHaveBeenCalledTimes(1);
    expect(mocks.syncActivation).not.toHaveBeenCalled();
  });
});
