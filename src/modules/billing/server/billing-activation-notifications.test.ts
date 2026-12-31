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
  notifyActivationConfirmed,
  notifyFirstLicenseBoletoRequested,
  notifyFirstLicenseBoletoSent,
  notifyFirstLicensePaymentReported,
  notifyLicenseRevoked,
} from './billing-activation-notifications';
import {
  notifyComodatoBoletoSent,
  notifyComodatoPaymentConfirmed,
  notifyComodatoPaymentReported,
  notifyComodatoWithdrawalResolved,
  notifyComodatoWithdrawalStarted,
} from './billing-comodato-notifications';
import { resolveLocationNotificationsOnCheckin } from '@/modules/locations/server/location-notification-hooks';

const tx = {} as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('billing & location notification hooks', () => {
  it('cobre solicitação, envio e relato de pagamento da 1ª licença (incluindo aviso ao GESTOR)', async () => {
    await notifyFirstLicenseBoletoRequested(tx, { chargeId: 'c1', consumerAccountId: 'a1', actorId: 'u-int', organizationId: 'org-int', managerId: 'org-ges' });
    await notifyFirstLicenseBoletoSent(tx, { chargeId: 'c1', organizationId: 'org-int', actorId: 'u-sup' });
    await notifyFirstLicensePaymentReported(tx, { chargeId: 'c1', organizationId: 'org-int', actorId: 'u-int', managerId: 'org-ges' });

    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(1, tx, expect.objectContaining({ targetOrganizationId: null, type: 'FIRST_LICENSE_BOLETO_REQUESTED' }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(2, tx, expect.objectContaining({ targetOrganizationId: 'org-ges', type: 'GESTOR_FIRST_LICENSE_ACTIVITY', dedupeKey: 'gestor:first-license-request:c1' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenNthCalledWith(1, tx, { targetOrganizationId: null, dedupeKey: 'billing:first-license-request:c1', resolvedBy: 'u-sup' });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(3, tx, expect.objectContaining({ targetOrganizationId: 'org-int', type: 'FIRST_LICENSE_BOLETO_SENT' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenNthCalledWith(2, tx, { targetOrganizationId: 'org-int', dedupeKey: 'billing:first-license-sent:c1', resolvedBy: 'u-int' });
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(4, tx, expect.objectContaining({ targetOrganizationId: null, type: 'FIRST_LICENSE_PAYMENT_REPORTED' }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(5, tx, expect.objectContaining({ targetOrganizationId: 'org-ges', type: 'GESTOR_FIRST_LICENSE_ACTIVITY', dedupeKey: 'gestor:first-license-paid:c1' }));
  });

  it('confirma ativação com licença ativa e pendência de localização', async () => {
    await notifyActivationConfirmed(tx, {
      chargeId: 'c1', organizationId: 'org-int', consumerAccountId: 'a1',
      activatedCount: 2, pendingLocationCount: 1, actorId: 'u-sup',
    });

    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledTimes(2);
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(1, tx, expect.objectContaining({ type: 'PAYMENT_CONFIRMED', targetOrganizationId: 'org-int' }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(2, tx, expect.objectContaining({ type: 'LICENSE_STATUS_CHANGED', groupCount: 2 }));
    expect(mocks.emitNotificationInTx).toHaveBeenNthCalledWith(3, tx, expect.objectContaining({ type: 'EQUIPMENT_PENDING_LOCATION', dedupeKey: 'location:pending:a1', groupCount: 1 }));
  });

  it('notifica revogação por estorno sem actorId', async () => {
    await notifyLicenseRevoked(tx, { chargeId: 'c2', organizationId: 'org-int', revokedCount: 3 });
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'LICENSE_STATUS_CHANGED', groupCount: 3, actorId: null }));
  });

  it('cobre ciclo de comodato: boleto, relato, confirmação, retirada e resolução', async () => {
    await notifyComodatoBoletoSent(tx, { installmentId: 'i1', organizationId: 'org-int', actorId: 'u-sup' });
    await notifyComodatoPaymentReported(tx, { installmentId: 'i1', organizationId: 'org-int', actorId: 'u-int', managerId: 'org-ges' });
    await notifyComodatoPaymentConfirmed(tx, { installmentId: 'i1', organizationId: 'org-int', actorId: 'u-sup' });
    await notifyComodatoWithdrawalStarted(tx, { withdrawalId: 'w1', organizationId: 'org-int', managerId: 'org-ges', serialNumber: 'SN-1', actorId: 'u-int' });
    await notifyComodatoWithdrawalResolved(tx, { withdrawalId: 'w1', organizationId: 'org-int', managerId: 'org-ges', actorId: 'u-ges' });

    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'COMODATO_PAYMENT_REPORTED', targetOrganizationId: null }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'GESTOR_COMODATO_PAYMENT_REPORTED', targetOrganizationId: 'org-ges', href: '/painel/gestores/integrador/org-int?aba=financeiro-b2b' }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'COMODATO_WITHDRAWAL_PENDING', targetOrganizationId: 'org-int' }));
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(tx, expect.objectContaining({ type: 'COMODATO_WITHDRAWAL_STARTED', targetOrganizationId: 'org-ges', href: '/painel/gestores/integrador/org-int?aba=financeiro-b2b' }));
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(tx, { targetOrganizationId: 'org-ges', dedupeKey: 'billing:comodato-withdrawal-gestor:w1', resolvedBy: 'u-ges' });
  });

  it('resolve pendência de localização e SLA 48h em check-in REGISTER e validação em VALIDATE', async () => {
    await resolveLocationNotificationsOnCheckin(tx, { organizationId: 'org-int', consumerAccountId: 'a1', kind: 'REGISTER', actorId: 'u-tec' });
    await resolveLocationNotificationsOnCheckin(tx, { organizationId: 'org-int', consumerAccountId: 'a1', kind: 'VALIDATE', actorId: 'u-tec' });

    expect(mocks.resolveNotificationsInTx).toHaveBeenNthCalledWith(1, tx, { targetOrganizationId: 'org-int', dedupeKey: 'location:pending:a1', resolvedBy: 'u-tec' });
    expect(mocks.resolveNotificationsInTx).toHaveBeenNthCalledWith(2, tx, { targetOrganizationId: null, dedupeKey: 'location:sla-expired:a1', resolvedBy: 'u-tec' });
    expect(mocks.resolveNotificationsInTx).toHaveBeenNthCalledWith(3, tx, { targetOrganizationId: 'org-int', dedupeKey: 'location:validate:a1', resolvedBy: 'u-tec' });
  });
});
