import { describe, it, expect, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  emitXeqmateSignalsForItems,
  emitXeqmateSignalsForScope,
} from './xeqmate-signal-emitter';

describe('XEQMATE Signal Emitter (Outbox)', () => {
  it('emite evento LICENSE_GRANTED sem PII para câmera terceiro e serviço acoplado', async () => {
    const outboxCreate = vi.fn().mockResolvedValue({ id: 'out-1' });
    const tx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'ci-1',
            consumerAccountId: 'acc-1',
            serialNumber: null,
            isThirdPartyHardware: true,
            product: { code: 'KMS-0104', isHardware: false },
            parentItem: null,
          },
        ]),
      },
      outboxEvent: { create: outboxCreate },
    } as unknown as TenantTransaction;

    const count = await emitXeqmateSignalsForItems(tx, {
      contractItemIds: ['ci-1'],
      trigger: 'LICENSE_ACTIVATED',
      authorized: true,
      status: 'ACTIVE',
      reason: '1ª licença confirmada.',
    });

    expect(count).toBe(1);
    expect(outboxCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventType: 'LICENSE_GRANTED',
        targetSystem: 'XEQMATE',
        status: 'PENDING',
        payload: expect.objectContaining({
          partner: 'XEQMATE',
          trigger: 'LICENSE_ACTIVATED',
          target: expect.objectContaining({
            contractItemId: 'ci-1',
            hardwareOrigin: 'THIRD_PARTY',
            serviceCode: 'KMS-0104',
          }),
        }),
      }),
    });
  });

  it('filtra itens contestados em emitXeqmateSignalsForScope para quitação parcial', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'ci-2' }])
      .mockResolvedValueOnce([
        {
          id: 'ci-2',
          consumerAccountId: 'acc-1',
          serialNumber: 'SN-200',
          isThirdPartyHardware: false,
          product: { code: 'KMS-0104', isHardware: false },
          parentItem: { serialNumber: 'SN-200', isThirdPartyHardware: false, product: { code: 'KME-0202' } },
        },
      ]);
    const outboxCreate = vi.fn().mockResolvedValue({ id: 'out-2' });
    const tx = {
      contractItem: { findMany },
      outboxEvent: { create: outboxCreate },
    } as unknown as TenantTransaction;

    await emitXeqmateSignalsForScope(tx, {
      organizationId: 'org-1',
      consumerAccountId: null,
      trigger: 'CLOSING_PARTIAL_SETTLED',
      authorized: true,
      status: 'ACTIVE',
      reason: 'Parcial.',
      excludeItemIds: ['ci-disputed'],
    });

    expect(findMany).toHaveBeenNthCalledWith(1, {
      where: expect.objectContaining({ id: { notIn: ['ci-disputed'] } }),
      select: { id: true },
    });
    expect(outboxCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventType: 'LICENSE_GRANTED',
        targetSystem: 'XEQMATE',
        payload: expect.objectContaining({ trigger: 'CLOSING_PARTIAL_SETTLED' }),
      }),
    });
  });
});
