import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import { scopeFromRole, type Session } from '@/server/session';
import { updateAccountCommercialTerms } from './update-commercial-terms-service';

const mocks = vi.hoisted(() => {
  const createTx = () => ({
    $executeRaw: vi.fn(),
    consumerAccount: { findFirst: vi.fn(), update: vi.fn() },
    integratorAccountMarginDefault: { upsert: vi.fn() },
    integratorMarginConfig: { updateMany: vi.fn(), create: vi.fn().mockResolvedValue({ id: 'cfg-1' }) },
    contractItem: { findMany: vi.fn() },
    equipmentRequest: { count: vi.fn().mockResolvedValue(0) },
    charge: { count: vi.fn().mockResolvedValue(0) },
    comodatoCharge: { count: vi.fn().mockResolvedValue(0) },
  });
  return { createTx, tx: createTx(), recordAudit: vi.fn() };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: unknown, _p: string, cb: (tx: unknown) => unknown) => cb(mocks.tx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: (...args: unknown[]) => mocks.recordAudit(...args) }));
vi.mock('@/modules/contracts/server/consumer-crm-service', () => ({ lockConsumerAccount: vi.fn() }));

const session: Session = {
  sessionId: 'sess-1', userId: 'user-1', email: 'int@khroma.test', role: 'INTEGRADOR',
  organizationId: 'org-1', scope: scopeFromRole('INTEGRADOR'), expiresAt: new Date('2026-12-31T23:59:59Z'),
};
const ACC_ID = '00000000-0000-4000-8000-000000000001';
const PRICE_36 = { termMonths: 36, amount: new Decimal('100.00'), validFrom: new Date('2025-01-01'), validTo: null };

beforeEach(() => { mocks.tx = mocks.createTx(); mocks.recordAudit.mockReset(); });

describe('updateAccountCommercialTerms', () => {
  it('atualiza vencimento, comodato, margem e base pré-travamento recalculando margens ativas', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACC_ID, dueDay: 10, dueDayLockedAt: null, contractTermMonths: 24,
      marginDefault: { lockedAt: null, marginPercent: new Decimal('20.00'), includeProductsInMargin: true },
    });
    mocks.tx.contractItem.findMany.mockResolvedValue([
      { isThirdPartyHardware: false, product: { id: 'hw-1', code: 'CAM-1', name: 'Camera', active: true, isHardware: true, equipmentPrice: null, comodatoMonths: 24, licensePrices: [PRICE_36] } },
      { isThirdPartyHardware: false, product: { id: 'srv-1', code: 'SRV-1', name: 'Servico', active: true, isHardware: false, equipmentPrice: null, comodatoMonths: null, licensePrices: [PRICE_36] } },
    ]);

    const result = await updateAccountCommercialTerms(session, {
      consumerAccountId: ACC_ID, dueDay: 15, contractTermMonths: 36, marginPercent: 30, includeProductsInMargin: false,
    });

    expect(result).toEqual({ dueDay: 15, contractTermMonths: 36, marginPercent: 30, includeProductsInMargin: false });
    expect(mocks.tx.consumerAccount.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ dueDay: 15, contractTermMonths: 36 }) }));
    expect(mocks.tx.integratorMarginConfig.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.tx.integratorMarginConfig.create).toHaveBeenCalledTimes(1);
  });

  it('recusa edição quando conta já está travada por dueDayLockedAt, lockedAt ou compromisso', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACC_ID, dueDay: 10, dueDayLockedAt: new Date(), contractTermMonths: 24, marginDefault: null,
    });
    await expect(updateAccountCommercialTerms(session, {
      consumerAccountId: ACC_ID, dueDay: 15, contractTermMonths: 24, marginPercent: 20, includeProductsInMargin: true,
    })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('recusa troca de prazo quando produto vinculado não possui preço vigente no novo prazo', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACC_ID, dueDay: 10, dueDayLockedAt: null, contractTermMonths: 24, marginDefault: null,
    });
    mocks.tx.contractItem.findMany.mockResolvedValue([
      { isThirdPartyHardware: false, product: { id: 'srv-1', code: 'SRV-1', name: 'Analitico', active: true, isHardware: false, equipmentPrice: null, comodatoMonths: null, licensePrices: [] } },
    ]);
    await expect(updateAccountCommercialTerms(session, {
      consumerAccountId: ACC_ID, dueDay: 10, contractTermMonths: 48, marginPercent: 10, includeProductsInMargin: true,
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('recusa dia de vencimento fora da faixa 1..31', async () => {
    await expect(updateAccountCommercialTerms(session, {
      consumerAccountId: ACC_ID, dueDay: 35, contractTermMonths: 24, marginPercent: 10, includeProductsInMargin: true,
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
