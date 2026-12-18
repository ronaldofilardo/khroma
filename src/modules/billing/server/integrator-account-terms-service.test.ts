import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { lockOrReadCommercialTerms, unlockCommercialTermsIfAccountEmpty } from './integrator-account-terms-service';

const mocks = vi.hoisted(() => {
  const createTx = () => ({
    integratorAccountMarginDefault: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
    integratorMarginConfig: { updateMany: vi.fn() },
    consumerAccount: { update: vi.fn() },
    contractItem: { count: vi.fn().mockResolvedValue(0) },
    charge: { count: vi.fn().mockResolvedValue(0) },
    comodatoCharge: { count: vi.fn().mockResolvedValue(0) },
    equipmentRequest: { count: vi.fn().mockResolvedValue(0) },
    auditLog: { create: vi.fn() },
  });
  return { createTx, tx: createTx(), recordAudit: vi.fn() };
});

vi.mock('@/server/audit', () => ({ recordAudit: (...args: unknown[]) => mocks.recordAudit(...args) }));

const session: Session = {
  sessionId: 'sess-1', userId: 'user-1', email: 'int@khroma.test', role: 'INTEGRADOR',
  organizationId: 'org-int-1', scope: scopeFromRole('INTEGRADOR'), expiresAt: new Date('2026-12-31T23:59:59Z'),
};
const asTx = () => mocks.tx as unknown as TenantTransaction;
const ACCOUNT_ID = '00000000-0000-4000-8000-000000000001';

beforeEach(() => { mocks.tx = mocks.createTx(); mocks.recordAudit.mockReset(); });

describe('integrator-account-terms-service', () => {
  it('salva termos de margem em rascunho (lockedAt=null) na 1ª inserção', async () => {
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue(null);
    mocks.tx.integratorAccountMarginDefault.create.mockResolvedValue({ id: 'def-1' });

    const res = await lockOrReadCommercialTerms(asTx(), session, {
      consumerAccountId: ACCOUNT_ID, requestedMarginPercent: 32.5, requestedIncludeProducts: true,
    });

    expect(res).toEqual({ marginPercent: 32.5, includeProducts: true, wasAlreadyLocked: false });
    expect(mocks.tx.integratorAccountMarginDefault.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ lockedAt: null }) }),
    );
  });

  it('atualiza termos enquanto rascunho (lockedAt=null)', async () => {
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue({
      id: 'def-1', marginPercent: new Decimal('25.00'), includeProductsInMargin: false, lockedAt: null,
    });

    const res = await lockOrReadCommercialTerms(asTx(), session, {
      consumerAccountId: ACCOUNT_ID, requestedMarginPercent: 40, requestedIncludeProducts: true,
    });

    expect(res).toEqual({ marginPercent: 40, includeProducts: true, wasAlreadyLocked: false });
    expect(mocks.tx.integratorAccountMarginDefault.update).toHaveBeenCalledTimes(1);
  });

  it('quando travado (lockedAt preenchido) ignora entrada do cliente e retorna termos travados', async () => {
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue({
      id: 'def-1', marginPercent: new Decimal('25.00'), includeProductsInMargin: false, lockedAt: new Date('2026-12-10T00:00:00Z'),
    });

    const res = await lockOrReadCommercialTerms(asTx(), session, {
      consumerAccountId: ACCOUNT_ID, requestedMarginPercent: 80, requestedIncludeProducts: true,
    });

    expect(res).toEqual({ marginPercent: 25, includeProducts: false, wasAlreadyLocked: true });
    expect(mocks.tx.integratorAccountMarginDefault.create).not.toHaveBeenCalled();
    expect(mocks.tx.integratorAccountMarginDefault.update).not.toHaveBeenCalled();
  });

  it('destrava termos e dueDayLockedAt quando conta fica sem ativos não-CRM e sem compromissos', async () => {
    await unlockCommercialTermsIfAccountEmpty(asTx(), session, ACCOUNT_ID);

    expect(mocks.tx.integratorAccountMarginDefault.deleteMany).toHaveBeenCalledTimes(1);
    expect(mocks.tx.integratorMarginConfig.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.tx.consumerAccount.update).toHaveBeenCalledWith({
      where: { id: ACCOUNT_ID },
      data: { contractTermMonths: 24, dueDayLockedAt: null, updatedBy: 'user-1' },
    });
    expect(mocks.recordAudit).toHaveBeenCalledWith(mocks.tx, 'user-1', 'org-int-1', expect.objectContaining({ action: 'UNLOCK_ACCOUNT_COMMERCIAL_TERMS' }));
  });

  it('não destrava se ainda restar ativo não-CRM ou cobrança não cancelada', async () => {
    mocks.tx.contractItem.count.mockResolvedValue(1);
    await unlockCommercialTermsIfAccountEmpty(asTx(), session, ACCOUNT_ID);
    mocks.tx.contractItem.count.mockResolvedValue(0);
    mocks.tx.charge.count.mockResolvedValue(1);
    await unlockCommercialTermsIfAccountEmpty(asTx(), session, ACCOUNT_ID);

    expect(mocks.tx.integratorAccountMarginDefault.deleteMany).not.toHaveBeenCalled();
  });
});
