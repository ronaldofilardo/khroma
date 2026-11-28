import { describe, it, expect, vi } from 'vitest';
import { reconcileConsumerAccountCrmService } from './consumer-crm-service';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mockSession: Session = {
  sessionId: 'sess-test',
  userId: 'user-integ',
  organizationId: 'org-integ-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  email: 'integrador@teste.com',
  expiresAt: new Date(Date.now() + 3600000),
};

describe('ensureConsumerAccountCrmService', () => {
  it('não ativa a licença básica quando não há uso ativo e aprovado', async () => {
    const mockTx = {
      $queryRaw: vi.fn(),
      contractItem: {
        findFirst: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([{ id: 'item-existing', status: 'DESLIGADO' }]),
        create: vi.fn(),
        update: vi.fn(),
      },
      product: { findFirst: vi.fn() },
      auditLog: { create: vi.fn() },
    } as unknown as TenantTransaction;

    await reconcileConsumerAccountCrmService(mockTx, mockSession, 'consumer-1');

    expect(mockTx.contractItem.create).not.toHaveBeenCalled();
    expect(mockTx.contractItem.update).not.toHaveBeenCalled();
    expect(mockTx.product.findFirst).not.toHaveBeenCalled();
  });

  it('mantém a licença básica ativa quando já existe uso aprovado', async () => {
    const mockTx = {
      $queryRaw: vi.fn(),
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({ id: 'eligible-item' }),
        findMany: vi.fn().mockResolvedValue([{ id: 'item-existing', status: 'LIGADO' }]),
        create: vi.fn(),
        update: vi.fn(),
      },
      product: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'prod-crm-uuid',
          licensePrices: [
            { validFrom: new Date('2026-01-01'), validTo: null, amount: { toString: () => '39.00' } },
          ],
        }),
      },
      auditLog: { create: vi.fn() },
    } as unknown as TenantTransaction;

    await reconcileConsumerAccountCrmService(mockTx, mockSession, 'consumer-1');
    expect(mockTx.contractItem.create).not.toHaveBeenCalled();
    expect(mockTx.contractItem.update).not.toHaveBeenCalled();
  });

  it('cria a licença KMS-0101 no nível da conta com status LIGADO quando produto possui preço vigente', async () => {
    const mockTx = {
      $queryRaw: vi.fn(),
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({ id: 'eligible-item' }),
        findMany: vi.fn().mockResolvedValue([]),
        create: vi.fn().mockResolvedValue({ id: 'new-crm-item' }),
      },
      product: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'prod-crm-uuid',
          licensePrices: [
            { validFrom: new Date('2026-01-01'), validTo: null, amount: { toString: () => '39.00' } },
          ],
        }),
      },
      auditLog: { create: vi.fn() },
    } as unknown as TenantTransaction;

    await reconcileConsumerAccountCrmService(mockTx, mockSession, 'consumer-1');
    expect(mockTx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-integ-1',
        consumerAccountId: 'consumer-1',
        productId: 'prod-crm-uuid',
        parentItemId: null,
        status: 'LIGADO',
      }),
    });
  });
});
