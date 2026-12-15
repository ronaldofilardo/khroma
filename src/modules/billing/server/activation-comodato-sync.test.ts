import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { FROZEN_NOW } from './billing-test-data';
import {
  confirmComodatoInstallmentsForChargeInTx,
  refundComodatoForActivationChargeInTx,
  syncComodatoOnReportPaymentInTx,
  syncComodatoOnSendBoletoInTx,
} from './activation-comodato-sync';

describe('activation-comodato-sync', () => {
  it('sincroniza envio de boleto e informe de pagamento na parcela 1 vinculada', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      chargeItem: { findMany: vi.fn().mockResolvedValue([{ comodatoInstallmentId: 'inst-1' }]) },
      comodatoInstallment: { findMany: vi.fn(), updateMany },
    } as unknown as TenantTransaction;

    await syncComodatoOnSendBoletoInTx(tx, {
      chargeId: 'chg-1', now: FROZEN_NOW, dueDate: FROZEN_NOW, boletoReference: 'BOL-01',
    });
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { boletoSentAt: FROZEN_NOW, boletoReference: 'BOL-01', dueDate: FROZEN_NOW },
      }),
    );

    await syncComodatoOnReportPaymentInTx(tx, { chargeId: 'chg-1', now: FROZEN_NOW });
    expect(updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { integratorReportedPaidAt: FROZEN_NOW } }),
    );
  });

  it('confirma parcela 1 na ativação do SUPORTE e atualiza comodatoMonthsElapsed no estoque', async () => {
    const instUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const chargeUpdate = vi.fn().mockResolvedValue({});
    const invUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      chargeItem: { findMany: vi.fn().mockResolvedValue([{ comodatoInstallmentId: 'inst-1' }]) },
      comodatoInstallment: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([{ id: 'inst-1', comodatoChargeId: 'com-1' }])
          .mockResolvedValueOnce([{ status: 'PAGA' }, { status: 'EMITIDA' }]),
        updateMany: instUpdateMany,
        count: vi.fn().mockResolvedValue(1),
      },
      comodatoCharge: { update: chargeUpdate },
      comodatoChargeInventory: { findMany: vi.fn().mockResolvedValue([{ inventoryId: 'inv-1' }]) },
      equipmentInventory: { updateMany: invUpdateMany },
    } as unknown as TenantTransaction;

    await confirmComodatoInstallmentsForChargeInTx(tx, {
      chargeId: 'chg-1', now: FROZEN_NOW, reason: 'Pago OK', actorUserId: 'user-sup',
    });

    expect(instUpdateMany).toHaveBeenCalledWith({ where: { id: { in: ['inst-1'] } }, data: { status: 'PAGA', paidAt: FROZEN_NOW } });
    expect(chargeUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'com-1' }, data: expect.objectContaining({ confirmedBy: 'SUPORTE_MANUAL' }) }),
    );
    expect(invUpdateMany).toHaveBeenCalledWith({ where: { id: { in: ['inv-1'] } }, data: { comodatoMonthsElapsed: 1 } });
  });

  it('estorna parcela 1 quitada quando a cobrança de ativação é estornada', async () => {
    const instUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const chargeUpdate = vi.fn().mockResolvedValue({});
    const tx = {
      chargeItem: { findMany: vi.fn().mockResolvedValue([{ comodatoInstallmentId: 'inst-1' }]) },
      comodatoInstallment: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([{ id: 'inst-1', comodatoChargeId: 'com-1' }])
          .mockResolvedValueOnce([{ status: 'ESTORNADA' }]),
        updateMany: instUpdateMany,
        count: vi.fn().mockResolvedValue(0),
      },
      comodatoCharge: { update: chargeUpdate },
      comodatoChargeInventory: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as TenantTransaction;

    await refundComodatoForActivationChargeInTx(tx, 'chg-1');
    expect(instUpdateMany).toHaveBeenCalledWith({ where: { id: { in: ['inst-1'] } }, data: { status: 'ESTORNADA', paidAt: null } });
    expect(chargeUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'com-1' } }));
  });
});
