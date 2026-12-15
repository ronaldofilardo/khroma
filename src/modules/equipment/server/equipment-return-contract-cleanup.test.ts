import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { cleanupReturnedContractItems } from './equipment-return-contract-cleanup';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-g',
    userId: 'user-gestor',
    organizationId: 'org-gestor',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('cleanupReturnedContractItems', () => {
  it('desliga filhos por parentItemId após limpar serialNumber e desativa CRM órfão com audit no integrador', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const createAudit = vi.fn().mockResolvedValue({});
    const tx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValue([{ id: 'parent-1', organizationId: 'org-integ' }]),
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany,
      },
      auditLog: { create: createAudit },
    };
    const now = new Date('2026-12-14T12:00:00.000Z');

    await cleanupReturnedContractItems(
      tx as unknown as TenantTransaction,
      buildGestorSession(),
      'acc-1',
      ['SN-01'],
      now,
    );

    expect(updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: { in: ['parent-1'] } },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now, serialNumber: null },
    });
    expect(updateMany).toHaveBeenNthCalledWith(2, {
      where: { parentItemId: { in: ['parent-1'] }, deletedAt: null, status: 'LIGADO' },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });
    expect(updateMany).toHaveBeenNthCalledWith(3, {
      where: {
        consumerAccountId: 'acc-1',
        deletedAt: null,
        status: 'LIGADO',
        product: { is: { code: 'KMS-0101' } },
      },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });
    expect(createAudit).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-integ',
        actorId: 'user-gestor',
        action: 'CLEANUP_RETURNED_CONTRACT_ITEMS',
      }),
    });
  });

  it('mantém CRM básico ligado quando restam outros ativos elegíveis na conta', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValue([{ id: 'parent-1', organizationId: 'org-integ' }]),
        findFirst: vi.fn().mockResolvedValue({ id: 'other-active' }),
        updateMany,
      },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };

    await cleanupReturnedContractItems(
      tx as unknown as TenantTransaction,
      buildGestorSession(),
      'acc-1',
      ['SN-01'],
      new Date('2026-12-14T12:00:00.000Z'),
    );

    expect(updateMany).toHaveBeenCalledTimes(2);
  });
});
