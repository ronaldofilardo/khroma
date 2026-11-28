import { describe, it, expect, vi } from 'vitest';
import { ensureConsumerAccountCrmService, CRM_APP_SERVICE_CODE } from './consumer-crm-service';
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
  it('não cria duplicata se a conta já possui o serviço KMS-0101', async () => {
    const mockTx = {
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({ id: 'item-existing', status: 'LIGADO' }),
        create: vi.fn(),
      },
      product: {
        findFirst: vi.fn(),
      },
    } as unknown as TenantTransaction;

    const result = await ensureConsumerAccountCrmService(mockTx, mockSession, 'consumer-1');
    expect(result.created).toBe(false);
    expect(result.contractItemId).toBe('item-existing');
    expect(mockTx.contractItem.create).not.toHaveBeenCalled();
  });

  it('cria a licença KMS-0101 no nível da conta com status LIGADO quando produto possui preço vigente', async () => {
    const mockTx = {
      contractItem: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'new-crm-item' }),
      },
      product: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'prod-crm-uuid',
          code: CRM_APP_SERVICE_CODE,
          name: 'Personalização de APP',
          licensePrices: [
            { validFrom: new Date('2026-01-01'), validTo: null, amount: { toString: () => '39.00' } },
          ],
        }),
      },
    } as unknown as TenantTransaction;

    const result = await ensureConsumerAccountCrmService(mockTx, mockSession, 'consumer-1');
    expect(result.created).toBe(true);
    expect(result.contractItemId).toBe('new-crm-item');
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
