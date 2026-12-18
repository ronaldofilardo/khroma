import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { startComodatoWithdrawal } from './comodato-withdrawal-service';
import { resolveWithdrawalAsReinstalled } from './comodato-withdrawal-reinstall-service';
import { applyWithdrawalPenalty } from './comodato-withdrawal-penalty-service';

const state = vi.hoisted(() => ({
  tx: {
    equipmentInventory: { findUnique: vi.fn(), update: vi.fn() },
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

const integratorSession: Session = {
  sessionId: 'sess-1', userId: 'user-int', role: 'INTEGRADOR', scope: 'INTEGRADOR',
  organizationId: 'org-int', email: 'int@khroma.local', expiresAt: new Date(),
};
const suporteSession: Session = {
  sessionId: 'sess-2', userId: 'user-sup', role: 'SUPORTE', scope: 'SUPORTE',
  organizationId: 'org-sup', email: 'sup@khroma.local', expiresAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'));
});
afterEach(() => vi.useRealTimers());

describe('comodato withdrawal lifecycle', () => {
  it('pausa parcelas em aberto, libera vínculo e abre janela de 30 dias', async () => {
    state.tx.equipmentInventory.findUnique.mockResolvedValue({
      id: INV_ID, serialNumber: 'SN-1', assignedOrgId: 'org-int', currentConsumerAccountId: ACC_ID, status: 'INSTALADO',
    });
    state.tx.comodatoWithdrawal.findFirst.mockResolvedValue(null);
    state.tx.comodatoChargeInventory.findFirst.mockResolvedValue({
      id: 'link-1',
      comodatoChargeId: 'com-1',
      comodatoCharge: {
        id: 'com-1', organizationId: 'org-int', managerId: 'org-mgr', consumerAccountId: ACC_ID,
        installments: [
          { id: 'i1', status: 'PAGA', amount: 100 },
          { id: 'i2', status: 'EMITIDA', amount: 100 },
          { id: 'i3', status: 'EMITIDA', amount: 100 },
        ],
      },
    });
    state.tx.comodatoWithdrawal.create.mockResolvedValue({ id: WDR_ID, status: 'AGUARDANDO_DESTINO' });

    const created = await startComodatoWithdrawal(integratorSession, { inventoryId: INV_ID });
    expect(created.id).toBe(WDR_ID);
    expect(state.tx.comodatoInstallment.updateMany).toHaveBeenCalledWith({
      where: { comodatoChargeId: 'com-1', status: 'EMITIDA' },
      data: { status: 'CANCELADA' },
    });
    expect(state.tx.comodatoChargeInventory.update).toHaveBeenCalledWith({
      where: { id: 'link-1' },
      data: { status: 'RELEASED', replacedAt: new Date('2026-12-01T12:00:00.000Z') },
    });
    expect(state.tx.comodatoWithdrawal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        remainingInstallments: 2,
        installmentAmount: 100,
        returnDeadlineAt: new Date('2026-12-31T12:00:00.000Z'),
      }),
    });
  });

  it('recusa multa antes dos 30 dias e aplica 20% exato após vencimento', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', status: 'AGUARDANDO_DESTINO',
      returnDeadlineAt: new Date('2026-12-31T12:00:00.000Z'), remainingInstallments: 24, installmentAmount: 100,
    });
    await expect(applyWithdrawalPenalty(suporteSession, { withdrawalId: WDR_ID })).rejects.toMatchObject({ code: 'CONFLICT' });

    vi.setSystemTime(new Date('2027-01-02T12:00:00.000Z'));
    state.tx.comodatoWithdrawal.update.mockResolvedValue({ id: WDR_ID, status: 'MULTA_APLICADA', penaltyAmount: 480 });
    const result = await applyWithdrawalPenalty(suporteSession, { withdrawalId: WDR_ID });
    expect(result.penaltyAmount).toBe(480);
    expect(result.hardwareOwnershipRetained).toBe(true);
  });

  it('reinstala em novo cliente reiniciando comodato 1/N dentro dos 30 dias', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', managerId: 'org-mgr', inventoryId: INV_ID,
      status: 'AGUARDANDO_DESTINO', returnDeadlineAt: new Date('2026-12-31T12:00:00.000Z'),
      inventory: { productId: 'prod-1' },
    });
    state.emitComodatoChargeInTx.mockResolvedValue('com-new');
    state.tx.comodatoWithdrawal.update.mockResolvedValue({ id: WDR_ID, status: 'REINSTALADO', reinstalledComodatoChargeId: 'com-new' });

    const updated = await resolveWithdrawalAsReinstalled(integratorSession, {
      withdrawalId: WDR_ID, consumerAccountId: ACC_ID, contractItemId: ITEM_ID,
    });
    expect(state.emitComodatoChargeInTx).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      consumerAccountId: ACC_ID, contractItemId: ITEM_ID, inventoryId: INV_ID, productId: 'prod-1',
    }));
    expect(updated.status).toBe('REINSTALADO');
  });
});
