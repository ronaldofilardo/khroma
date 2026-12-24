import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  comodatoWithdrawal: { findUnique: vi.fn(), update: vi.fn() },
  consumerAccount: { findFirst: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  emitComodato: vi.fn(),
  canSimulate: vi.fn(() => true),
  emitAsaas: vi.fn(),
  validateSync: vi.fn(),
  notifyResolved: vi.fn(),
  recordAudit: vi.fn(),
  isRecordNotFound: vi.fn(() => false),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/server/persistence-errors', () => ({ isRecordNotFoundError: mocks.isRecordNotFound }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('./comodato-charge-service', () => ({ emitComodatoChargeInTx: mocks.emitComodato }));
vi.mock('./asaas-charge-creator', () => ({ canSimulateAsaasBoleto: mocks.canSimulate }));
vi.mock('./comodato-asaas-emitter', () => ({ emitAsaasBoletosForComodato: mocks.emitAsaas }));
vi.mock('./comodato-withdrawal-effects', () => ({ validateAndSyncReinstalledHardware: mocks.validateSync }));
vi.mock('./billing-comodato-notifications', () => ({ notifyComodatoWithdrawalResolved: mocks.notifyResolved }));

import { resolveWithdrawalAsReinstalled } from './comodato-withdrawal-reinstall-service';

const withdrawalId = '11111111-1111-4111-8111-111111111111';
const accountId = '22222222-2222-4222-8222-222222222222';
const itemId = '33333333-3333-4333-8333-333333333333';
const validInput = { withdrawalId, consumerAccountId: accountId, contractItemId: itemId };

const intSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1',
  organizationId: 'org-1',
  email: 'i@khroma.local',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
};

const activeWithdrawal = {
  id: withdrawalId,
  organizationId: 'org-1',
  managerId: 'mgr-1',
  inventoryId: 'inv-1',
  status: 'AGUARDANDO_DESTINO',
  returnDeadlineAt: new Date('2030-01-01T00:00:00.000Z'),
  inventory: { productId: 'prod-1' },
};

describe('resolveWithdrawalAsReinstalled', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.comodatoWithdrawal.findUnique.mockResolvedValue(activeWithdrawal);
    mockTx.consumerAccount.findFirst.mockResolvedValue({ id: accountId, contractTermMonths: null });
    mocks.emitComodato.mockResolvedValue('cmd-new');
    mockTx.comodatoWithdrawal.update.mockResolvedValue({ id: withdrawalId, reinstalledComodatoChargeId: 'cmd-new' });
  });

  it('valida payload, ausência e escopo do integrador', async () => {
    await expect(resolveWithdrawalAsReinstalled(intSession, { withdrawalId: 'bad' })).rejects.toThrow(ValidationError);

    mockTx.comodatoWithdrawal.findUnique.mockResolvedValueOnce(null);
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(NotFoundError);

    mockTx.comodatoWithdrawal.findUnique.mockResolvedValueOnce({ ...activeWithdrawal, organizationId: 'org-other' });
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(ForbiddenError);
  });

  it('bloqueia status inválido, prazo vencido, conta ausente ou falha de emissão', async () => {
    mockTx.comodatoWithdrawal.findUnique.mockResolvedValueOnce({ ...activeWithdrawal, status: 'REINSTALADO' });
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(ConflictError);

    mockTx.comodatoWithdrawal.findUnique.mockResolvedValueOnce({
      ...activeWithdrawal, returnDeadlineAt: new Date('2020-01-01T00:00:00.000Z'),
    });
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(ConflictError);

    mockTx.consumerAccount.findFirst.mockResolvedValueOnce(null);
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(NotFoundError);

    mocks.emitComodato.mockResolvedValueOnce(null);
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(ConflictError);
  });

  it('reinstala, audita, notifica e emite boletos Asaas fora de simulação', async () => {
    mocks.canSimulate.mockReturnValueOnce(false);
    await resolveWithdrawalAsReinstalled(intSession, validInput);
    expect(mocks.validateSync).toHaveBeenCalledWith(mockTx, intSession, expect.objectContaining({ termMonths: 24 }));
    expect(mocks.emitAsaas).toHaveBeenCalledWith('cmd-new');
  });

  it('trata conflito concorrente ao atualizar retirada', async () => {
    mocks.isRecordNotFound.mockReturnValueOnce(true);
    mockTx.comodatoWithdrawal.update.mockRejectedValueOnce(new Error('not found'));
    await expect(resolveWithdrawalAsReinstalled(intSession, validInput)).rejects.toThrow(ConflictError);
  });
});
