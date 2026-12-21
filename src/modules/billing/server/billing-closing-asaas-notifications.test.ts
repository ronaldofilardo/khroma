import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({
  emitNotificationInTx: vi.fn().mockResolvedValue('notif-1'),
  resolveNotificationsInTx: vi.fn().mockResolvedValue(1),
  findOrg: vi.fn().mockResolvedValue({ managerId: 'org-ges' }),
}));

vi.mock('@/modules/notifications/server/notification-emitter', () => ({
  emitNotificationInTx: mocks.emitNotificationInTx,
  resolveNotificationsInTx: mocks.resolveNotificationsInTx,
}));

import {
  notifyClosingDisputeOpened,
  notifyClosingDisputeResolved,
  notifyClosingReportCommitted,
  notifyClosingSettled,
  resolveClosingDisputeWithdrawn,
} from './billing-closing-notifications';
import {
  notifyAccessBlockChanged,
  notifyAsaasEventAnomaly,
  notifyIntegratorAsaasPaid,
  notifyIntegratorAsaasStatus,
} from './billing-asaas-notifications';

const tx = { organization: { findUnique: mocks.findOrg } } as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findOrg.mockResolvedValue({ managerId: 'org-ges' });
});

describe('closing, dispute, block & Asaas notification hooks', () => {
  it('cobre emissão, contestação, resolução, retirada e quitação de fechamento', async () => {
    await notifyClosingReportCommitted(tx, { reportId: 'r1', organizationId: 'org-int', period: '2026-12', acceptedByIntegrator: false, actorId: 'u-sup' });
    await notifyClosingDisputeOpened(tx, { disputeId: 'd1', reportId: 'r1', organizationId: 'org-int', managerId: 'org-ges', actorId: 'u-int' });
    await notifyClosingDisputeResolved(tx, { disputeId: 'd1', organizationId: 'org-int', managerId: 'org-ges', decision: 'CONFIRMADA', actorId: 'u-ges' });
    await resolveClosingDisputeWithdrawn(tx, { disputeId: 'd2', managerId: null, actorId: 'u-int' });
    await notifyClosingSettled(tx, { entityId: 'r1', organizationId: 'org-int', isComplement: false, actorId: 'u-sup' });

    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'CLOSING_REPORT_EMITTED', targetOrganizationId: 'org-int' }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'CLOSING_DISPUTE_OPENED', targetOrganizationId: 'org-ges' }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'CLOSING_DISPUTE_RESOLVED', targetOrganizationId: 'org-int' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: null, dedupeKey: 'closing:dispute:d2', resolvedBy: 'u-int' });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'PAYMENT_CONFIRMED', dedupeKey: 'closing:settled:r1' }));
  });

  it('notifica bloqueio de integrador e libera ao desbloquear', async () => {
    await notifyAccessBlockChanged(tx, { organizationId: 'org-int', scope: 'INTEGRADOR', consumerAccountId: null, blocked: true });
    await notifyAccessBlockChanged(tx, { organizationId: 'org-int', scope: 'INTEGRADOR', consumerAccountId: null, blocked: false });

    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'CLOSING_OVERDUE_OR_BLOCKED', targetOrganizationId: 'org-int' }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'CLOSING_OVERDUE_BLOCKED', targetOrganizationId: null }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'INTEGRATOR_ACCESS_CHANGED', targetOrganizationId: 'org-ges' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'org-int', dedupeKey: 'access:blocked:integrator:org-int', resolvedBy: null });
  });

  it('alerta inadimplência de conta ao gestor sem expor valores (F39)', async () => {
    await notifyAccessBlockChanged(tx, { organizationId: 'org-int', scope: 'CONTA', consumerAccountId: 'acc-1', blocked: true });
    const gestorCall = mocks.emitNotificationInTx.mock.calls.find((call) => call[1].type === 'CONSUMER_DELINQUENCY_ALERT');
    expect(gestorCall?.[1].targetOrganizationId).toBe('org-ges');
    expect(gestorCall?.[1].body).not.toMatch(/R\$|\d+[.,]\d{2}/);
  });

  it('emite anomalia Asaas como aviso ao suporte e eventos próprios exclusivos ao integrador', async () => {
    await notifyAsaasEventAnomaly(tx, { eventId: 'evt-1', outcome: 'AMOUNT_MISMATCH' });
    await notifyIntegratorAsaasPaid(tx, { chargeId: 'chg-1', organizationId: 'org-int' });
    await notifyIntegratorAsaasStatus(tx, { organizationId: 'org-int', status: 'INVALID_KEY' });
    await notifyIntegratorAsaasStatus(tx, { organizationId: 'org-int', status: 'CONNECTED' });

    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(1, tx, expect.objectContaining({ targetOrganizationId: null, type: 'ASAAS_EVENT_ANOMALY' }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(2, tx, expect.objectContaining({ targetOrganizationId: 'org-int', type: 'INTEGRATOR_ASAAS_PAID' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'org-int', dedupeKey: 'integrator-asaas:pending-links:org-int', resolvedBy: null });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(3, tx, expect.objectContaining({ targetOrganizationId: 'org-int', type: 'INTEGRATOR_ASAAS_ERROR' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'org-int', dedupeKey: 'integrator-asaas:error:org-int', resolvedBy: null });
  });
});
