import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import { parseOptionalMarginInput, upsertActiveMarginForProducts } from './integrator-margin-upsert-service';

const mocks = vi.hoisted(() => {
  const createModel = () => ({ findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() });
  const createTx = () => ({
    consumerAccount: createModel(),
    product: createModel(),
    integratorMarginConfig: createModel(),
    integratorAccountMarginDefault: createModel(),
    auditLog: createModel(),
  });
  return { createTx, tx: createTx() };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((session: unknown, _p: string, cb: (tx: unknown, s: unknown) => Promise<unknown>) => cb(mocks.tx, session)),
}));

const dec = (value: number) => new Decimal(value.toFixed(2));
const license = (amount: number) => [{ amount: dec(amount), validFrom: new Date('2026-01-01'), validTo: null }];
const makeProduct = (id: string, code: string, isHardware: boolean, price: number, equip = 0) => ({
  id, code, isHardware, equipmentPrice: equip > 0 ? dec(equip) : null, comodatoMonths: equip > 0 ? 24 : null, licensePrices: license(price),
});
const sessionOf = (role: UserRole = 'INTEGRADOR', orgId = 'org-int-1'): Session => ({
  sessionId: 'sess-1', userId: 'user-1', email: 'int@khroma.test', role, organizationId: orgId,
  scope: scopeFromRole(role), expiresAt: new Date('2026-12-31T23:59:59Z'),
});

beforeEach(() => {
  mocks.tx = mocks.createTx();
  mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue(null);
  mocks.tx.integratorAccountMarginDefault.create.mockResolvedValue({ id: 'def-1' });
});

describe('integrator-margin-upsert-service', () => {
  it('aplica margem apenas sobre serviços (ignora hardware e CRM) quando includeProducts=false', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1' });
    mocks.tx.product.findMany.mockResolvedValue([makeProduct('hw-1', 'TOT-01', true, 150, 1920), makeProduct('svc-1', 'SRV-01', false, 100), makeProduct('crm-1', 'KMS-0101', false, 50)]);
    mocks.tx.integratorMarginConfig.findFirst.mockResolvedValue(null);
    mocks.tx.integratorMarginConfig.create.mockResolvedValue({ id: 'cfg-1' });

    const count = await upsertActiveMarginForProducts(sessionOf(), { consumerAccountId: 'acc-1', productIds: ['hw-1', 'svc-1', 'crm-1'], includeProducts: false, marginPercent: 35 });

    expect(count).toBe(1);
    expect(mocks.tx.integratorMarginConfig.create).toHaveBeenCalledTimes(1);
    expect(mocks.tx.integratorMarginConfig.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ productId: 'svc-1', khromaLicensePrice: dec(100), finalClientAmount: dec(135), status: 'ATIVO' }),
    }));
  });

  it('inclui hardware (sem CRM) quando includeProducts=true e arquiva ATIVO anterior', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1' });
    mocks.tx.product.findMany.mockResolvedValue([makeProduct('hw-1', 'TOT-01', true, 150, 1920), makeProduct('crm-1', 'KMC-0101', false, 50)]);
    mocks.tx.integratorMarginConfig.findFirst.mockResolvedValue({ id: 'old-active' });
    mocks.tx.integratorMarginConfig.create.mockResolvedValue({ id: 'cfg-2' });

    const count = await upsertActiveMarginForProducts(sessionOf(), { consumerAccountId: 'acc-1', productIds: ['hw-1', 'crm-1'], includeProducts: true, marginPercent: 20 });

    expect(count).toBe(1);
    expect(mocks.tx.integratorMarginConfig.update).toHaveBeenCalledWith({ where: { id: 'old-active' }, data: { status: 'ARQUIVADO', updatedBy: 'user-1' } });
    expect(mocks.tx.integratorMarginConfig.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ productId: 'hw-1', khromaLicensePrice: dec(150), comodatoAmount: dec(0), finalClientAmount: dec(180) }),
    }));
  });

  it('quando marginPercent=0 apenas arquiva ativa anterior sem criar nova', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1' });
    mocks.tx.product.findMany.mockResolvedValue([makeProduct('svc-1', 'SRV-01', false, 100)]);
    mocks.tx.integratorMarginConfig.findFirst.mockResolvedValue({ id: 'old-active' });

    const count = await upsertActiveMarginForProducts(sessionOf(), { consumerAccountId: 'acc-1', productIds: ['svc-1'], includeProducts: false, marginPercent: 0 });

    expect(count).toBe(0);
    expect(mocks.tx.integratorMarginConfig.update).toHaveBeenCalledTimes(1);
    expect(mocks.tx.integratorMarginConfig.create).not.toHaveBeenCalled();
  });

  it.each(['SUPORTE', 'GESTOR', 'FUNCIONARIO'] as const)('nega papel %s (403)', async (role) => {
    await expect(upsertActiveMarginForProducts(sessionOf(role), { consumerAccountId: 'acc-1', productIds: ['svc-1'], includeProducts: false, marginPercent: 10 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('retorna 404 para conta consumidora de outro Integrador', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue(null);
    await expect(upsertActiveMarginForProducts(sessionOf('INTEGRADOR', 'org-int-2'), { consumerAccountId: 'acc-1', productIds: ['svc-1'], includeProducts: false, marginPercent: 10 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('parseOptionalMarginInput lê vírgula, padrão true e false explícito', () => {
    const fd = new FormData();
    expect(parseOptionalMarginInput(fd)).toEqual({ includeProducts: true });
    fd.set('marginPercent', '35,5');
    fd.set('includeProductsInMargin', 'false');
    expect(parseOptionalMarginInput(fd)).toEqual({ marginPercent: 35.5, includeProducts: false });
  });

  it('ignora margem enviada pelo cliente quando conta já tem termos travados', async () => {
    mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: 'acc-1' });
    mocks.tx.integratorAccountMarginDefault.findUnique.mockResolvedValue({ marginPercent: dec(20), includeProductsInMargin: true });
    mocks.tx.product.findMany.mockResolvedValue([makeProduct('eq-1', 'TOT01', true, 150, 2400)]);
    mocks.tx.integratorMarginConfig.findMany.mockResolvedValue([]);
    mocks.tx.integratorMarginConfig.create.mockResolvedValue({ id: 'cfg-locked' });

    await upsertActiveMarginForProducts(sessionOf(), {
      consumerAccountId: 'acc-1', productIds: ['eq-1'], includeProducts: false, marginPercent: 99,
    });

    expect(mocks.tx.integratorMarginConfig.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ marginPercent: dec(20) }),
    }));
  });
});
