import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({ emit: vi.fn(), resolve: vi.fn() }));
vi.mock('@/modules/notifications/server/notification-emitter', () => ({
  emitNotificationInTx: mocks.emit,
  resolveNotificationsInTx: mocks.resolve,
}));

import { notifyKitShortageEscalated } from './kit-escalation-notifications';

describe('notifyKitShortageEscalated', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolve pendência do gestor e emite notificações com rótulos completos', async () => {
    await notifyKitShortageEscalated({} as TenantTransaction, {
      originRequestId: 'orig-1',
      originRequestCode: 'SOL-1',
      requesterOrgId: 'int-1',
      gestorOrgId: 'mgr-1',
      gestorName: 'Gestor SP',
      requesterName: 'Int Alpha',
      actorId: 'u-1',
      createdEntries: [{ id: 'e-1', quantity: 2, requestCode: 'SOL-2', productLabel: 'Camera Pro' }],
    });

    expect(mocks.resolve).toHaveBeenCalledTimes(1);
    expect(mocks.emit).toHaveBeenCalledTimes(2);
    expect(mocks.emit).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({
        title: 'Kit SOL-1 — Gestor SP',
        body: 'Camera Pro · 2 un. · SOL-2 (Int Alpha).',
      }),
    );
  });

  it('usa textos de fallback quando nomes opcionais e productLabel estão ausentes', async () => {
    await notifyKitShortageEscalated({} as TenantTransaction, {
      originRequestId: 'orig-1',
      originRequestCode: 'SOL-1',
      requesterOrgId: 'int-1',
      gestorOrgId: 'mgr-1',
      actorId: 'u-1',
      createdEntries: [{ id: 'e-1', quantity: 3 }],
    });

    expect(mocks.emit).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({
        title: 'Faltantes de kit encaminhados ao suporte',
        body: 'Gestor encaminhou 3 unidade(s) do kit SOL-1 para o estoque central.',
      }),
    );
  });
});
