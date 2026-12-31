import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({
  emitNotificationInTx: vi.fn().mockResolvedValue('notif-1'),
  resolveNotificationsInTx: vi.fn().mockResolvedValue(1),
}));

vi.mock('@/modules/notifications/server/notification-emitter', () => ({
  emitNotificationInTx: mocks.emitNotificationInTx,
  resolveNotificationsInTx: mocks.resolveNotificationsInTx,
}));

import {
  notifyEquipmentRequestClosed,
  notifyEquipmentRequestCreated,
  notifyEquipmentRequestEscalated,
} from './equipment-request-notifications';
import {
  notifyEquipmentDispatched,
  notifyEquipmentReceiptConfirmed,
  notifyEquipmentRmaOpened,
} from './equipment-custody-notifications';

const tx = {} as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('equipment notification hooks', () => {
  it('emite pedido direto ao central, avisa gestor e não auto-notifica distribuidor', async () => {
    await notifyEquipmentRequestCreated(tx, {
      requestId: 'req-1', requestCode: 'PED-001', destination: 'SUPORTE_CENTRAL',
      targetOrgId: null, quantity: 12, actorId: 'user-1', requesterOrgId: 'int-org', gestorOrgId: 'gestor-org',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(1, tx, expect.objectContaining({ targetOrganizationId: null, type: 'EQUIPMENT_REQUEST_CENTRAL', groupCount: 12, dedupeKey: 'equipment:request:req-1' }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(2, tx, expect.objectContaining({ targetOrganizationId: 'gestor-org', type: 'GESTOR_PORTFOLIO_EQUIPMENT_ALERT', dedupeKey: 'gestor:equipment-request:req-1' }));
    await notifyEquipmentRequestCreated(tx, { requestId: 'req-self', requestCode: 'PED-009', destination: 'SUPORTE_CENTRAL', targetOrgId: null, quantity: 1, actorId: 'g-1', requesterOrgId: 'gestor-org', gestorOrgId: 'gestor-org' });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledTimes(3);
  });

  it('emite pedido ao gestor distribuidor com targetOrganizationId do gestor', async () => {
    await notifyEquipmentRequestCreated(tx, {
      requestId: 'req-2', requestCode: 'PED-002', destination: 'GESTOR_DISTRIBUIDOR',
      targetOrgId: 'gestor-org', quantity: 3, actorId: 'user-1',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ targetOrganizationId: 'gestor-org', type: 'EQUIPMENT_REQUEST_DISTRIBUTOR', groupCount: 3 }),
    );
  });

  it('resolve pendência no gestor e emite escala para suporte + aviso ao integrador', async () => {
    await notifyEquipmentRequestEscalated(tx, {
      escalatedId: 'req-esc', originRequestId: 'req-orig', requesterOrgId: 'int-org',
      gestorOrgId: 'gestor-org', quantity: 4, actorId: 'gestor-user',
    });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, {
      targetOrganizationId: 'gestor-org', dedupeKey: 'equipment:request:req-orig', resolvedBy: 'gestor-user',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledTimes(2);
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      1, tx, expect.objectContaining({ targetOrganizationId: null, type: 'EQUIPMENT_REQUEST_ESCALATED' }),
    );
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      2, tx, expect.objectContaining({ targetOrganizationId: 'int-org', type: 'EQUIPMENT_REQUEST_UPDATED' }),
    );
  });

  it('resolve pendência e notifica solicitante em recusa', async () => {
    await notifyEquipmentRequestClosed(tx, {
      requestId: 'req-3', requestCode: 'PED-003', destination: 'SUPORTE_CENTRAL',
      targetOrgId: null, requesterOrgId: 'int-org', status: 'RECUSADO', actorId: 'sup-1',
    });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, {
      targetOrganizationId: null, dedupeKey: 'equipment:request:req-3', resolvedBy: 'sup-1',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(
      tx, expect.objectContaining({ targetOrganizationId: 'int-org', type: 'EQUIPMENT_REQUEST_UPDATED' }),
    );
  });

  it('agrupa despacho e resolve pedido integral', async () => {
    await notifyEquipmentDispatched(tx, {
      targetOrgId: 'int-org', toDistributor: false, count: 5, requestId: 'req-4',
      requestCode: 'PED-004', isPartial: false, resolvedTargetOrgId: 'gestor-org', actorId: 'gestor-user',
    });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, {
      targetOrganizationId: 'gestor-org', dedupeKey: 'equipment:request:req-4', resolvedBy: 'gestor-user',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      1, tx, expect.objectContaining({ targetOrganizationId: 'int-org', type: 'EQUIPMENT_DISPATCHED_INTEGRATOR', groupCount: 5 }),
    );
  });

  it('resolve despacho recebido, avisa gestor e cria pendência de instalação para equipe', async () => {
    await notifyEquipmentReceiptConfirmed(tx, {
      stage: 'INTEGRADOR', receiverOrgId: 'int-org', originOrgId: 'gestor-org', count: 2, actorId: 'int-user',
    });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, {
      targetOrganizationId: 'int-org', dedupeKey: 'equipment:dispatch:integrator:int-org', resolvedBy: 'int-user',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      1, tx, expect.objectContaining({ targetOrganizationId: 'int-org', type: 'EQUIPMENT_AWAITING_INSTALL', groupCount: 2 }),
    );
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      2, tx, expect.objectContaining({ targetOrganizationId: 'gestor-org', type: 'EQUIPMENT_RECEIPT_CONFIRMED', groupCount: 2 }),
    );
  });

  it('emite RMA para o suporte central (/painel/distribuicao) e alerta ao GESTOR', async () => {
    await notifyEquipmentRmaOpened(tx, { oldSerial: 'SN-OLD-01', kitId: 'kit-1', actorId: 'int-user', organizationId: 'int-org', managerId: 'gestor-org' });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(1, tx, expect.objectContaining({ targetOrganizationId: null, type: 'EQUIPMENT_RMA_OPENED', href: '/painel/distribuicao', dedupeKey: 'equipment:rma:SN-OLD-01' }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(2, tx, expect.objectContaining({ targetOrganizationId: 'gestor-org', type: 'GESTOR_PORTFOLIO_EQUIPMENT_ALERT', href: '/painel/distribuicao', dedupeKey: 'gestor:rma:SN-OLD-01' }));
  });
});
