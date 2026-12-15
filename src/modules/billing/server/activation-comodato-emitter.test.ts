import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ACCOUNT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { syncActivationComodatoForChargeInTx } from './activation-comodato-emitter';

describe('syncActivationComodatoForChargeInTx', () => {
  it('emite ComodatoCharge + linha COMODATO e atualiza totalAmount da cobrança de ativação', async () => {
    const comodatoCreate = vi.fn().mockResolvedValue({ id: 'com-1' });
    const chargeItemCreate = vi.fn().mockResolvedValue({ id: 'ci-com-1' });
    const chargeUpdate = vi.fn().mockResolvedValue({ id: 'chg-1' });
    const tx = {
      contractItem: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([{ id: 'sv-1', parentItemId: 'hw-1', equipmentKitId: null }])
          .mockResolvedValueOnce([
            { id: 'hw-1', productId: 'prod-hw', serialNumber: 'SN-100', product: { code: 'CAM-PRO' } },
          ]),
      },
      equipmentInventory: { findMany: vi.fn().mockResolvedValue([{ id: 'inv-1', serialNumber: 'SN-100' }]) },
      comodatoCharge: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([
            {
              id: 'com-1', contractItemId: 'hw-1', productId: 'prod-hw', status: 'EMITIDA',
              product: { code: 'CAM-PRO' },
              installments: [{ id: 'inst-1', totalInstallments: 24, amount: 50, status: 'EMITIDA', boletoSentAt: null }],
            },
          ]),
        findFirst: vi.fn().mockResolvedValue(null),
        create: comodatoCreate,
      },
      comodatoChargeInventory: { findFirst: vi.fn().mockResolvedValue(null), upsert: vi.fn().mockResolvedValue({}) },
      product: {
        findUnique: vi.fn().mockResolvedValue({ id: 'prod-hw', isHardware: true, equipmentPrice: 1200, comodatoMonths: 24, licensePrices: [] }),
      },
      organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org-1', isDistributor: false, managerId: 'mgr-1' }) },
      consumerAccount: { findUnique: vi.fn().mockResolvedValue({ contractTermMonths: 24 }) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
      chargeItem: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([{ amount: 100 }, { amount: 50 }]),
        create: chargeItemCreate,
      },
      charge: { update: chargeUpdate },
    } as unknown as TenantTransaction;

    const result = await syncActivationComodatoForChargeInTx(tx, {
      session: buildSession(), chargeId: 'chg-1', consumerAccountId: ACCOUNT_ID, serviceContractItemIds: ['sv-1'], now: FROZEN_NOW,
    });

    expect(result).toEqual({ changed: true, totalAmount: 150 });
    expect(comodatoCreate).toHaveBeenCalledTimes(1);
    expect(chargeItemCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ type: 'COMODATO', comodatoInstallmentId: 'inst-1', amount: 50 }) }),
    );
    expect(chargeUpdate).toHaveBeenCalledWith({ where: { id: 'chg-1', organizationId: 'org-1' }, data: { totalAmount: 150 } });
  });

  it('cancela rascunho de comodato órfão quando serviço é removido antes do envio do boleto', async () => {
    const comodatoUpdate = vi.fn().mockResolvedValue({});
    const instUpdateMany = vi.fn().mockResolvedValue({ count: 24 });
    const invDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const itemDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const chargeUpdate = vi.fn().mockResolvedValue({});
    const tx = {
      contractItem: { findMany: vi.fn().mockResolvedValue([]) },
      comodatoCharge: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([
            {
              id: 'com-draft', contractItemId: 'hw-1', productId: 'prod-hw', status: 'EMITIDA',
              product: { code: 'CAM-PRO' },
              installments: [{ id: 'inst-1', totalInstallments: 24, amount: 50, status: 'EMITIDA', boletoSentAt: null }],
            },
          ])
          .mockResolvedValueOnce([]),
        update: comodatoUpdate,
      },
      comodatoInstallment: { updateMany: instUpdateMany },
      comodatoChargeInventory: { deleteMany: invDeleteMany },
      chargeItem: {
        findMany: vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ amount: 100 }]),
        deleteMany: itemDeleteMany,
      },
      charge: { update: chargeUpdate },
    } as unknown as TenantTransaction;

    const result = await syncActivationComodatoForChargeInTx(tx, {
      session: buildSession(), chargeId: 'chg-1', consumerAccountId: ACCOUNT_ID, serviceContractItemIds: [], now: FROZEN_NOW,
    });

    expect(result).toEqual({ changed: true, totalAmount: 100 });
    expect(comodatoUpdate).toHaveBeenCalledWith({ where: { id: 'com-draft' }, data: { status: 'CANCELADA' } });
    expect(invDeleteMany).toHaveBeenCalledWith({ where: { comodatoChargeId: 'com-draft' } });
    expect(itemDeleteMany).toHaveBeenCalledWith({ where: { chargeId: 'chg-1', comodatoInstallmentId: 'inst-1' } });
  });
});
