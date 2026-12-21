import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError } from '@/server/errors';

const WDR_ID = '22222222-2222-4222-8222-222222222222';
const INV_ID = '11111111-1111-4111-8111-111111111111';
const ACC_ID = '33333333-3333-4333-8333-333333333333';
const ITEM_ID = '44444444-4444-4444-8444-444444444444';

const state = vi.hoisted(() => ({
  tx: {
    comodatoWithdrawal: { findUnique: vi.fn(), update: vi.fn() },
    equipmentInventory: { findUnique: vi.fn(), update: vi.fn() },
    equipmentMovement: { createMany: vi.fn() },
    consumerAccount: { findFirst: vi.fn() },
    contractItem: { findFirst: vi.fn() },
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

import { resolveWithdrawalAsReturned } from './comodato-withdrawal-resolution-service';
import { resolveWithdrawalAsReinstalled } from './comodato-withdrawal-reinstall-service';

const makeSession = (role: Session['role'], scope: Session['scope'], organizationId: string): Session => ({
  sessionId: 's1', userId: `u-${role}`, role, scope, organizationId,
  email: 'u@khroma.local', expiresAt: new Date('2027-01-01T00:00:00Z'),
});

beforeEach(() => vi.clearAllMocks());

describe('comodato withdrawal resolution & guards', () => {
  it('GESTOR confirma devolução preservando distributorOrgId e gravando movimento', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', managerId: 'org-ges', inventoryId: INV_ID, status: 'AGUARDANDO_DESTINO',
    });
    state.tx.comodatoWithdrawal.update.mockResolvedValue({ id: WDR_ID, status: 'DEVOLVIDO' });
    state.tx.equipmentInventory.findUnique.mockResolvedValue({
      id: INV_ID, status: 'CONSIGNADO_INTEGRADOR', distributorOrgId: 'org-ges',
    });

    await resolveWithdrawalAsReturned(makeSession('GESTOR', 'GESTOR', 'org-ges'), { withdrawalId: WDR_ID });
    expect(state.tx.equipmentInventory.update).toHaveBeenCalledWith({
      where: { id: INV_ID },
      data: {
        status: 'ESTOQUE_GESTOR', assignedOrgId: null, currentConsumerAccountId: null, updatedBy: 'u-GESTOR',
      },
    });
    expect(state.tx.equipmentMovement.createMany).toHaveBeenCalledTimes(1);
  });

  it('GESTOR é bloqueado quando não é o distribuidor responsável pelo equipamento', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', managerId: 'org-ges', inventoryId: INV_ID, status: 'AGUARDANDO_DESTINO',
    });
    state.tx.comodatoWithdrawal.update.mockResolvedValue({ id: WDR_ID, status: 'DEVOLVIDO' });
    state.tx.equipmentInventory.findUnique.mockResolvedValue({
      id: INV_ID, status: 'CONSIGNADO_INTEGRADOR', distributorOrgId: 'org-outro',
    });

    await expect(
      resolveWithdrawalAsReturned(makeSession('GESTOR', 'GESTOR', 'org-ges'), { withdrawalId: WDR_ID }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('reinstalação recusa contractItemId inválido para a conta de destino', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', managerId: 'org-ges', inventoryId: INV_ID,
      status: 'AGUARDANDO_DESTINO', returnDeadlineAt: new Date('2027-06-01T00:00:00Z'),
      inventory: { productId: 'prod-1' },
    });
    state.tx.consumerAccount.findFirst.mockResolvedValue({ id: ACC_ID, contractTermMonths: 24 });
    state.emitComodatoChargeInTx.mockResolvedValue('com-new');
    state.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(
      resolveWithdrawalAsReinstalled(makeSession('INTEGRADOR', 'INTEGRADOR', 'org-int'), {
        withdrawalId: WDR_ID, consumerAccountId: ACC_ID, contractItemId: ITEM_ID,
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('converte P2025 em ConflictError na devolução concorrente', async () => {
    state.tx.comodatoWithdrawal.findUnique.mockResolvedValue({
      id: WDR_ID, organizationId: 'org-int', managerId: 'org-ges', inventoryId: INV_ID, status: 'AGUARDANDO_DESTINO',
    });
    state.tx.comodatoWithdrawal.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.16.0' }),
    );
    await expect(
      resolveWithdrawalAsReturned(makeSession('SUPORTE', 'SUPORTE', 'org-sup'), { withdrawalId: WDR_ID }),
    ).rejects.toThrow(ConflictError);
  });
});
