import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ensureStandaloneHardwareComodatoInTx } from './standalone-hardware-comodato-service';

const emitMock = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock('./comodato-charge-service', () => ({ emitComodatoChargeInTx: emitMock }));

const SESSION: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

describe('ensureStandaloneHardwareComodatoInTx', () => {
  it('retorna zero quando tx não suporta ou não há hardware elegível', async () => {
    expect(await ensureStandaloneHardwareComodatoInTx({} as unknown as TenantTransaction, { session: SESSION, consumerAccountId: 'ca-1', now: new Date() })).toEqual({ emittedCount: 0 });
    const txEmpty = {
      contractItem: { findMany: vi.fn().mockResolvedValueOnce([]) },
      comodatoCharge: { findFirst: vi.fn() },
    } as unknown as TenantTransaction;
    expect(await ensureStandaloneHardwareComodatoInTx(txEmpty, { session: SESSION, consumerAccountId: 'ca-1', now: new Date() })).toEqual({ emittedCount: 0 });
  });

  it('emite comodato apenas para hardware sem serviço ativo vinculado', async () => {
    const tx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValueOnce([
          { id: 'hw-skip-null', productId: null, serialNumber: null, equipmentKitId: null },
          { id: 'hw-linked', productId: 'p-1', serialNumber: 'SN-1', equipmentKitId: 'kit-1' },
          { id: 'hw-free', productId: 'p-2', serialNumber: 'SN-2', equipmentKitId: null },
        ]),
        count: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0),
      },
      comodatoCharge: { findFirst: vi.fn() },
      equipmentInventory: { findFirst: vi.fn().mockResolvedValueOnce({ id: 'inv-2' }) },
    } as unknown as TenantTransaction;

    const res = await ensureStandaloneHardwareComodatoInTx(tx, {
      session: SESSION, consumerAccountId: 'ca-1', assetIds: ['hw-free'], now: new Date(),
    });
    expect(res).toEqual({ emittedCount: 1 });
    expect(emitMock).toHaveBeenCalledTimes(1);
  });
});
