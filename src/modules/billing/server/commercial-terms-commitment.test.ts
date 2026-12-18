import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  hasAccountCommercialCommitment,
  lockAccountCommercialTermsOnCommitment,
  unlockCommercialTermsIfNoCommitment,
} from './commercial-terms-commitment';

const mocks = vi.hoisted(() => {
  const createTx = () => ({
    equipmentRequest: { count: vi.fn().mockResolvedValue(0) },
    charge: { count: vi.fn().mockResolvedValue(0) },
    comodatoCharge: { count: vi.fn().mockResolvedValue(0) },
    contractItem: { count: vi.fn().mockResolvedValue(0) },
    consumerAccount: { updateMany: vi.fn() },
    integratorAccountMarginDefault: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    auditLog: { create: vi.fn() },
  });
  return { createTx, tx: createTx(), recordAudit: vi.fn() };
});

vi.mock('@/server/audit', () => ({ recordAudit: (...args: unknown[]) => mocks.recordAudit(...args) }));

const session: Session = {
  sessionId: 'sess-1', userId: 'user-1', email: 'int@khroma.test', role: 'INTEGRADOR',
  organizationId: 'org-1', scope: scopeFromRole('INTEGRADOR'), expiresAt: new Date('2026-12-31T23:59:59Z'),
};
const asTx = () => mocks.tx as unknown as TenantTransaction;

beforeEach(() => { mocks.tx = mocks.createTx(); mocks.recordAudit.mockReset(); });

describe('commercial-terms-commitment', () => {
  it('detecta compromisso apenas quando há pedido, cobrança, comodato ou ativo ligado elegível', async () => {
    expect(await hasAccountCommercialCommitment(asTx(), 'acc-1')).toBe(false);
    mocks.tx.equipmentRequest.count.mockResolvedValueOnce(1);
    expect(await hasAccountCommercialCommitment(asTx(), 'acc-1')).toBe(true);
    expect(mocks.tx.contractItem.count).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ isThirdPartyHardware: false }) }),
    );
  });

  it('trava dueDayLockedAt e lockedAt do rascunho existente no ponto de compromisso', async () => {
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue({ id: 'def-1', lockedAt: null });

    await lockAccountCommercialTermsOnCommitment(asTx(), session, 'acc-1', 'EQUIPMENT_REQUEST');

    expect(mocks.tx.consumerAccount.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'acc-1', dueDayLockedAt: null } }),
    );
    expect(mocks.tx.integratorAccountMarginDefault.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'def-1' }, data: expect.objectContaining({ lockedAt: expect.any(Date) }) }),
    );
    expect(mocks.recordAudit).toHaveBeenCalledWith(mocks.tx, 'user-1', 'org-1', expect.objectContaining({ action: 'LOCK_ACCOUNT_COMMERCIAL_TERMS' }));
  });

  it('cria registro travado padrão quando conta ativa sem rascunho prévio', async () => {
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue(null);

    await lockAccountCommercialTermsOnCommitment(asTx(), session, 'acc-1', 'ACTIVATION');

    expect(mocks.tx.integratorAccountMarginDefault.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ consumerAccountId: 'acc-1', lockedAt: expect.any(Date) }) }),
    );
  });

  it('destrava mantendo valores salvos quando não resta compromisso e bloqueia se ainda existir', async () => {
    const unlocked = await unlockCommercialTermsIfNoCommitment(asTx(), session, 'acc-1');
    expect(unlocked).toBe(true);
    expect(mocks.tx.integratorAccountMarginDefault.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { lockedAt: null, updatedBy: 'user-1' } }),
    );

    mocks.tx.charge.count.mockResolvedValueOnce(1);
    expect(await unlockCommercialTermsIfNoCommitment(asTx(), session, 'acc-1')).toBe(false);
  });
});
