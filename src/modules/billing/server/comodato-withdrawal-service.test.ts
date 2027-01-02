import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { startComodatoWithdrawal } from './comodato-withdrawal-service';
import { resolveWithdrawalAsReinstalled } from './comodato-withdrawal-reinstall-service';
import { applyWithdrawalPenalty } from './comodato-withdrawal-penalty-service';

const state = vi.hoisted(() => ({
  tx: {
    equipmentInventory: { findUnique: vi.fn(), update: vi.fn() },
    equipmentMovement: { createMany: vi.fn() },
    consumerAccount: { findFirst: vi.fn() },
    contractItem: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
    comodatoWithdrawal: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    comodatoChargeInventory: { findFirst: vi.fn(), update: vi.fn() },
    comodatoInstallment: { updateMany: vi.fn() },
    comodatoCharge: { update: vi.fn() },
    auditLog: { create: vi.fn() },
  },
  emitComodatoChargeInTx: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => Promise<unknown>) => cb(state.tx)),
}));
vi.mock('./comodato-charge-service', () => ({
  emitComodatoChargeInTx: state.emitComodatoChargeInTx,
}));

const INV_ID = '11111111-1111-4111-8111-111111111111';
const WDR_ID = '22222222-2222-4222-8222-222222222222';
const ACC_ID = '33333333-3333-4333-8333-333333333333';
const ITEM_ID = '44444444-4444-4444-8444-444444444444';
const intSession: Session = {
  sessionId: 's1', userId: 'u-int', role: 'INTEGRADOR', scope: 'INTEGRADOR',
  organizationId: 'org-int', email: 'int@khroma.local', expiresAt: new Date(),
};
const supSession: Session = {
  sessionId: 's2', userId: 'u-sup', role: 'SUPORTE', scope: 'SUPORTE',
  organizationId: 'org-sup', email: 'sup@khroma.local', expiresAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'));
});
afterEach(() => vi.useRealTimers());

describe('comodato withdrawal lifecycle', () => {
  it('pausa parcelas, desliga ativo do Cliente A e abre janela de 30 dias', async () => {
    state.tx.equipmentInventory.findUnique.mockResolvedValue({
      id: INV_ID, serialNumber: 'SN-1', status: 'INSTALADO', assignedOrgId: 'org-int', currentConsumerAccountId: ACC_ID,
    });
    state.tx.comodatoWithdrawal.findFirst.mockResolvedValue(null);
    state.tx.contractItem.findMany.mockResolvedValue([{ id: 'hw-1' }]);
    state.tx.comodatoChargeInventory.findFirst.mockResolvedValue({
      id: 'link-1',
      comodatoCharge: {
        id: 'com-1', organizationId: 'org-int', managerId: 'org-mgr', consumerAccountId: ACC_ID, contractItemId: 'hw-1',
        installments: [{ id: 'i1', status: 'PAGA', amount: 100 }, { id: 'i2', status: 'EMITIDA', amount: 100 }],
      },
    });
    state.tx.comodatoWithdrawal.create.mockResolvedValue({ id: WDR_ID, status: 'AGUARDANDO_DESTINO' });
    const created = await startComodatoWithdrawal(intSession, { inventoryId: INV_ID });
    expect(created.id).toBe(WDR_ID);
    expect(state.tx.comodatoInstallment.updateMany).toHaveBeenCalledWith({
      where: { comodatoChargeId: 'com-1', status: { in: ['EMITIDA', 'VENCIDA'] } },
      data: { status: 'CANCELADA' },
    });
    expect(state.tx.comodatoCharge.update).toHaveBeenCalledWith({
      where: { id: 'com-1' },
      data: { status: 'PAGA', updatedBy: 'u-int' },
    });
    expect(state.tx.equipmentMovement.createMany).toHaveBeenCalledTimes(1);
    expect(state.tx.contractItem.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: { in: ['hw-1'] }, organizationId: 'org-int' }),
      data: expect.objectContaining({ status: 'DESLIGADO', activationStatus: 'DESATIVADO' }),
    }));
  });

  it('recusa multa antes dos 30 dias e aplica 20% exato após vencimento', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', status: 'AGUARDANDO_DESTINO',
      returnDeadlineAt: new Date('2026-12-31T12:00:00.000Z'), remainingInstallments: 24, installmentAmount: 100,
    });
    await expect(applyWithdrawalPenalty(supSession, { withdrawalId: WDR_ID })).rejects.toMatchObject({ code: 'CONFLICT' });
    vi.setSystemTime(new Date('2027-01-02T12:00:00.000Z'));
    state.tx.comodatoWithdrawal.update.mockResolvedValue({ id: WDR_ID, status: 'MULTA_APLICADA', penaltyAmount: 480 });
    const result = await applyWithdrawalPenalty(supSession, { withdrawalId: WDR_ID });
    expect(result.penaltyAmount).toBe(480);
    expect(result.hardwareOwnershipRetained).toBe(true);
  });

  it('reinstala reiniciando 0/48 e recusa quando emissão do novo comodato falha', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', managerId: 'org-mgr', inventoryId: INV_ID,
      status: 'AGUARDANDO_DESTINO', returnDeadlineAt: new Date('2026-12-31T12:00:00.000Z'),
      inventory: { productId: 'prod-1' },
    });
    state.tx.consumerAccount.findFirst.mockResolvedValue({ id: ACC_ID, contractTermMonths: 48 });
    state.tx.contractItem.findFirst.mockResolvedValue({ id: ITEM_ID });
    state.emitComodatoChargeInTx.mockResolvedValueOnce(null);
    await expect(resolveWithdrawalAsReinstalled(intSession, {
      withdrawalId: WDR_ID, consumerAccountId: ACC_ID, contractItemId: ITEM_ID,
    })).rejects.toMatchObject({ code: 'CONFLICT' });

    state.emitComodatoChargeInTx.mockResolvedValueOnce('com-new');
    state.tx.comodatoWithdrawal.update.mockResolvedValue({ id: WDR_ID, status: 'REINSTALADO', reinstalledComodatoChargeId: 'com-new' });
    const updated = await resolveWithdrawalAsReinstalled(intSession, {
      withdrawalId: WDR_ID, consumerAccountId: ACC_ID, contractItemId: ITEM_ID,
    });
    expect(state.tx.equipmentInventory.update).toHaveBeenCalledWith({
      where: { id: INV_ID },
      data: expect.objectContaining({ status: 'INSTALADO', comodatoMonthsElapsed: 0, comodatoMonthsTotal: 48 }),
    });
    expect(state.tx.equipmentMovement.createMany).toHaveBeenCalledTimes(1);
    expect(updated.status).toBe('REINSTALADO');
  });
});
