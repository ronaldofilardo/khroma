import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { cleanupReturnedComodatoLinks } from './equipment-return-comodato-cleanup';

const NOW = new Date('2026-12-21T12:00:00.000Z');
const mocks = vi.hoisted(() => ({
  linkFindMany: vi.fn(),
  linkUpdateMany: vi.fn(),
  linkCount: vi.fn(),
  instUpdateMany: vi.fn(),
  instFindMany: vi.fn(),
  chargeUpdate: vi.fn(),
  withdrawalUpdateMany: vi.fn(),
}));

const tx = {
  comodatoChargeInventory: {
    findMany: mocks.linkFindMany,
    updateMany: mocks.linkUpdateMany,
    count: mocks.linkCount,
  },
  comodatoInstallment: {
    updateMany: mocks.instUpdateMany,
    findMany: mocks.instFindMany,
  },
  comodatoCharge: { update: mocks.chargeUpdate },
  comodatoWithdrawal: { updateMany: mocks.withdrawalUpdateMany },
} as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('cleanupReturnedComodatoLinks', () => {
  it('libera vínculo, cancela parcelas abertas, atualiza cabeçalho para PAGA e encerra retirada', async () => {
    mocks.linkFindMany.mockResolvedValue([{ id: 'lnk-1', comodatoChargeId: 'cc-1' }]);
    mocks.linkCount.mockResolvedValue(0);
    mocks.instFindMany.mockResolvedValue([{ status: 'PAGA' }, { status: 'CANCELADA' }]);

    await cleanupReturnedComodatoLinks(tx, ['inv-1'], NOW);

    expect(mocks.linkUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ['lnk-1'] } },
      data: { status: 'RELEASED', replacedAt: NOW },
    });
    expect(mocks.instUpdateMany).toHaveBeenCalledWith({
      where: { comodatoChargeId: 'cc-1', status: { in: ['EMITIDA', 'VENCIDA'] } },
      data: { status: 'CANCELADA' },
    });
    expect(mocks.chargeUpdate).toHaveBeenCalledWith({
      where: { id: 'cc-1' },
      data: { status: 'PAGA' },
    });
    expect(mocks.withdrawalUpdateMany).toHaveBeenCalledWith({
      where: { inventoryId: { in: ['inv-1'] }, status: { in: ['AGUARDANDO_DESTINO', 'MULTA_APLICADA'] } },
      data: { status: 'DEVOLVIDO', resolvedAt: NOW },
    });
  });

  it('não cancela parcelas quando outra unidade da mesma ComodatoCharge segue ativa', async () => {
    mocks.linkFindMany.mockResolvedValue([{ id: 'lnk-1', comodatoChargeId: 'cc-multi' }]);
    mocks.linkCount.mockResolvedValue(1);

    await cleanupReturnedComodatoLinks(tx, ['inv-1'], NOW);

    expect(mocks.linkUpdateMany).toHaveBeenCalledTimes(1);
    expect(mocks.instUpdateMany).not.toHaveBeenCalled();
    expect(mocks.chargeUpdate).not.toHaveBeenCalled();
    expect(mocks.withdrawalUpdateMany).toHaveBeenCalledTimes(1);
  });

  it('ignora chamada com lista vazia ou mock mínimo sem tabelas de comodato', async () => {
    await cleanupReturnedComodatoLinks(tx, [], NOW);
    await cleanupReturnedComodatoLinks({} as TenantTransaction, ['inv-1'], NOW);
    expect(mocks.linkFindMany).not.toHaveBeenCalled();
  });
});
