import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ForbiddenError } from '@/server/errors';

const mockTx = {
  comodatoWithdrawal: { findMany: vi.fn() },
  comodatoChargeInventory: { findMany: vi.fn() },
} as unknown as TenantTransaction;

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: TenantTransaction) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { listComodatoWithdrawals, queryComodatoWithdrawalsTx } from './comodato-withdrawal-read-service';

const baseSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-1',
  organizationId: 'org-1',
  email: 'u@khroma.local',
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

const sampleRows = [
  {
    id: 'w-1',
    inventoryId: 'inv-1',
    status: 'AGUARDANDO_DESTINO',
    remainingInstallments: 4,
    installmentAmount: 50,
    returnDeadlineAt: new Date('2020-01-01T00:00:00.000Z'),
    penaltyAmount: 25,
    inventory: { serialNumber: 'SN-1', product: { name: 'Camera Pro' } },
  },
  {
    id: 'w-2',
    inventoryId: 'inv-2',
    status: 'CONCLUIDA',
    remainingInstallments: 0,
    installmentAmount: 50,
    returnDeadlineAt: new Date('2030-01-01T00:00:00.000Z'),
    penaltyAmount: null,
    inventory: { serialNumber: 'SN-2', product: { name: 'Camera Lite' } },
  },
];

describe('comodato-withdrawal-read-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mockTx.comodatoWithdrawal.findMany).mockResolvedValue(sampleRows as never);
    vi.mocked(mockTx.comodatoChargeInventory.findMany).mockResolvedValue([
      { inventory: { id: 'inv-3', serialNumber: 'SN-3', product: { name: 'Sensor' } } },
    ] as never);
  });

  it('mapeia retiradas e carrega elegíveis para SUPORTE e INTEGRADOR', async () => {
    const res = await listComodatoWithdrawals(baseSession);
    expect(res.withdrawals[0]).toMatchObject({ id: 'w-1', penaltyAmount: 25, isOverdue: true });
    expect(res.withdrawals[1]).toMatchObject({ id: 'w-2', penaltyAmount: null, isOverdue: false });
    expect(res.withdrawableInventories).toHaveLength(1);
  });

  it('não busca inventários elegíveis quando scope é GESTOR', async () => {
    const gestorSession: Session = { ...baseSession, role: 'GESTOR', scope: 'GESTOR' };
    const res = await queryComodatoWithdrawalsTx(mockTx, gestorSession);
    expect(res.withdrawableInventories).toEqual([]);
    expect(mockTx.comodatoChargeInventory.findMany).not.toHaveBeenCalled();
  });

  it('rejeita escopo não autorizado', async () => {
    await expect(
      listComodatoWithdrawals({ ...baseSession, role: 'ESTOQUISTA', scope: 'ESTOQUISTA' }),
    ).rejects.toThrow(ForbiddenError);
  });
});
