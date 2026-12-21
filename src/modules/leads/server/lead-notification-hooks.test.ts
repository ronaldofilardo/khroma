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
  notifyLeadAssigned,
  notifyLeadDelegated,
  notifyLeadIngested,
  resolveLeadNotifications,
} from './lead-notification-hooks';
import {
  notifyAccountStatusChanged,
  notifyPortfolioLinkChanged,
  resolveLegalAcceptanceNotification,
} from '@/modules/hierarchy/server/hierarchy-notification-hooks';

const tx = {} as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('leads & hierarchy notification hooks', () => {
  it('emite LEAD_UNROUTED para suporte quando lead não tem parceiro', async () => {
    await notifyLeadIngested(tx, {
      leadId: 'l1', leadName: 'Maria', ddd: '99', status: 'UNROUTED', assignedOrgId: null,
    });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(
      tx, expect.objectContaining({ targetOrganizationId: null, type: 'LEAD_UNROUTED', dedupeKey: 'lead:unrouted:l1' }),
    );
  });

  it('distingue lead atribuído para GESTOR vs INTEGRADOR', async () => {
    await notifyLeadIngested(tx, {
      leadId: 'l2', leadName: 'João', ddd: '11', status: 'ASSIGNED', assignedOrgId: 'ges-1', responsibleType: 'GESTOR',
    });
    await notifyLeadIngested(tx, {
      leadId: 'l3', leadName: 'Ana', ddd: '21', status: 'ASSIGNED', assignedOrgId: 'int-1', responsibleType: 'INTEGRADOR',
    });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      1, tx, expect.objectContaining({ targetOrganizationId: 'ges-1', type: 'LEAD_ASSIGNED_GESTOR' }),
    );
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(
      2, tx, expect.objectContaining({ targetOrganizationId: 'int-1', type: 'LEAD_ASSIGNED_INTEGRATOR' }),
    );
  });

  it('resolve pendências anteriores ao atribuir, delegar e converter/descartar lead', async () => {
    await notifyLeadAssigned(tx, {
      leadId: 'l1', leadName: 'Maria', previousOrgId: 'ges-1', targetOrgId: 'ges-2', isGestorTarget: true, actorId: 'u-sup',
    });
    await notifyLeadDelegated(tx, {
      leadId: 'l1', leadName: 'Maria', previousOrgId: 'ges-2', integratorOrgId: 'int-1', actorId: 'u-ges',
    });
    await resolveLeadNotifications(tx, { leadId: 'l1', assignedOrgId: 'int-1', actorId: 'u-int' });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: null, dedupeKey: 'lead:unrouted:l1', resolvedBy: 'u-sup' });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'ges-2', dedupeKey: 'lead:assigned:l1', resolvedBy: 'u-ges' });
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'int-1', dedupeKey: 'lead:assigned:l1', resolvedBy: 'u-int' });
  });

  it('emite avisos de carteira, reativação e resolve aceite legal', async () => {
    await notifyPortfolioLinkChanged(tx, {
      targetOrgId: 'ges-2', title: 'Carteira transferida', body: '3 integradores.', entityId: 'ges-2', dedupeKey: 'hierarchy:t:1', groupCount: 3, actorId: 'u-sup',
    });
    await notifyAccountStatusChanged(tx, {
      targetOrgId: 'int-1', title: 'Organização reativada', body: 'Acesso ativo.', entityId: 'int-1', dedupeKey: 'hierarchy:r:1', actorId: 'u-sup',
    });
    await resolveLegalAcceptanceNotification(tx, { organizationId: 'int-1', userId: 'u-int' });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(1, tx, expect.objectContaining({ type: 'PORTFOLIO_LINK_CHANGED', groupCount: 3 }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(2, tx, expect.objectContaining({ type: 'ACCOUNT_STATUS_CHANGED', targetOrganizationId: 'int-1' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'int-1', dedupeKey: 'compliance:acceptance:u-int', resolvedBy: 'u-int' });
  });
});
