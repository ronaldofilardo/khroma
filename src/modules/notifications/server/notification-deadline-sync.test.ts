import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenError } from '@/server/errors';
import { assertAuthorized } from '@/server/authorize';
import { scopeFromRole, type Session } from '@/server/session';
import {
  classifyClosingOverdueBracket,
  isSlaExpired,
  isWithinUpcomingWindow,
} from '../domain/notification-deadline-rules';

const mocks = vi.hoisted(() => {
  const tx = {
    organization: { findMany: vi.fn() },
    geolocationPolicyConfig: { findFirst: vi.fn() },
    contractItem: { findMany: vi.fn() },
    closingReport: { findMany: vi.fn() },
    charge: { findMany: vi.fn() },
    comodatoWithdrawal: { findMany: vi.fn() },
    installationLocation: { findMany: vi.fn() },
  };
  return {
    tx,
    emitNotificationInTx: vi.fn().mockResolvedValue('notif-1'),
    resolveNotificationsInTx: vi.fn().mockResolvedValue(1),
    executeTenantTransaction: vi.fn(
      async (session: Session, permission: string, callback: (txArg: unknown) => Promise<unknown>) => {
        assertAuthorized(session, permission as Parameters<typeof assertAuthorized>[1]);
        return callback(tx);
      },
    ),
  };
});

vi.mock('@/server/tenant-transaction', () => ({ executeTenantTransaction: mocks.executeTenantTransaction }));
vi.mock('./notification-emitter', () => ({
  emitNotificationInTx: mocks.emitNotificationInTx,
  resolveNotificationsInTx: mocks.resolveNotificationsInTx,
}));

import { syncDeadlineNotifications } from './notification-deadline-sync-service';

const NOW = new Date('2026-12-21T12:00:00Z');
const buildSession = (role: Session['role']): Session => ({
  sessionId: 's1', userId: 'u1', organizationId: 'org-1', role,
  scope: scopeFromRole(role), email: 'u@khroma.test', expiresAt: new Date('2027-01-01T00:00:00Z'),
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('notification deadline rules & sync', () => {
  it('classifica faixas de atraso, janela futura e SLA de localização', () => {
    expect(classifyClosingOverdueBracket(new Date('2026-12-22T12:00:00Z'), NOW)).toBeNull();
    expect(classifyClosingOverdueBracket(new Date('2026-12-10T12:00:00Z'), NOW)).toBe('ATRASO_1_30');
    expect(classifyClosingOverdueBracket(new Date('2026-11-10T12:00:00Z'), NOW)).toBe('ATRASO_31_60');
    expect(classifyClosingOverdueBracket(new Date('2026-09-01T12:00:00Z'), NOW)).toBe('ATRASO_60_MAIS');
    expect(isWithinUpcomingWindow(new Date('2026-12-23T12:00:00Z'), NOW, 3)).toBe(true);
    expect(isWithinUpcomingWindow(new Date('2026-12-30T12:00:00Z'), NOW, 3)).toBe(false);
    expect(isSlaExpired(new Date('2026-12-19T11:00:00Z'), NOW, 48)).toBe(true);
    expect(isSlaExpired(new Date('2026-12-20T12:00:00Z'), NOW, 48)).toBe(false);
  });

  it('bloqueia ESTOQUISTA no sync sob demanda', async () => {
    await expect(syncDeadlineNotifications(buildSession('ESTOQUISTA'), NOW)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('emite LOCATION_SLA_EXPIRED ao SUPORTE quando SLA 48h vence', async () => {
    mocks.tx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce({ pendingLocationSlaHours: 48 });
    mocks.tx.contractItem.findMany.mockResolvedValueOnce([
      { consumerAccountId: 'acc-1', paymentConfirmedAt: new Date('2026-12-18T10:00:00Z') },
    ]);
    const result = await syncDeadlineNotifications(buildSession('SUPORTE'), NOW);
    expect(result.syncedCount).toBe(1);
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(mocks.tx, expect.objectContaining({ targetOrganizationId: null, type: 'LOCATION_SLA_EXPIRED' }));
  });

  it('emite INTEGRATOR_OVERDUE_BRACKET (cutoffDate/GERADO) e GESTOR_LOCATION_SLA_ALERT sem valores', async () => {
    mocks.tx.organization.findMany.mockResolvedValueOnce([{ id: 'int-1', name: 'Integrador Alfa' }]);
    mocks.tx.closingReport.findMany.mockResolvedValueOnce([
      { id: 'rep-1', organizationId: 'int-1', period: '2026-10', cutoffDate: new Date('2026-11-10T12:00:00Z'), dueDate: null },
    ]);
    mocks.tx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce({ pendingLocationSlaHours: 48 });
    mocks.tx.contractItem.findMany.mockResolvedValueOnce([
      { organizationId: 'int-1', paymentConfirmedAt: new Date('2026-12-18T10:00:00Z') },
    ]);
    const result = await syncDeadlineNotifications(buildSession('GESTOR'), NOW);
    expect(result.syncedCount).toBe(2);
    const first = mocks.emitNotificationInTx.mock.calls[0]?.[1];
    expect(first.dedupeKey).toBe('gestor:overdue:rep-1:ATRASO_31_60');
    expect(first.title).toContain('Integrador Alfa');
    expect(first.href).toBe('/painel/gestores/integrador/int-1?aba=financeiro-b2b');
    expect(first.body).not.toMatch(/R\$|\d+[.,]\d{2}/);
    const second = mocks.emitNotificationInTx.mock.calls[1]?.[1];
    expect(second).toMatchObject({ type: 'GESTOR_LOCATION_SLA_ALERT', groupCount: 1, dedupeKey: 'gestor:location-sla:int-1' });
  });

  it('emite prazos próximos e parcelas pendentes agrupadas ao INTEGRADOR e visita ao FUNCIONARIO', async () => {
    mocks.tx.closingReport.findMany.mockResolvedValueOnce([{ id: 'r1', period: '2026-12', cutoffDate: new Date('2026-12-23T12:00:00Z'), dueDate: null }]);
    mocks.tx.charge.findMany.mockResolvedValueOnce([{ id: 'c1' }, { id: 'c2' }]);
    mocks.tx.comodatoWithdrawal.findMany.mockResolvedValueOnce([]);
    const intRes = await syncDeadlineNotifications(buildSession('INTEGRADOR'), NOW);
    expect(intRes.syncedCount).toBe(2);
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(mocks.tx, expect.objectContaining({ type: 'INTEGRATOR_ASAAS_PENDING_LINK', groupCount: 2 }));

    mocks.tx.installationLocation.findMany.mockResolvedValueOnce([{ consumerAccountId: 'acc-1' }]);
    const funcRes = await syncDeadlineNotifications(buildSession('FUNCIONARIO'), NOW);
    expect(funcRes.syncedCount).toBe(1);
    expect(mocks.emitNotificationInTx).toHaveBeenCalledWith(mocks.tx, expect.objectContaining({ type: 'LOCATION_VALIDATION_DUE' }));
  });

  it('resolve INTEGRATOR_ASAAS_PENDING_LINK quando não há parcelas pendentes', async () => {
    mocks.tx.closingReport.findMany.mockResolvedValueOnce([]);
    mocks.tx.charge.findMany.mockResolvedValueOnce([]);
    mocks.tx.comodatoWithdrawal.findMany.mockResolvedValueOnce([]);
    await syncDeadlineNotifications(buildSession('INTEGRADOR'), NOW);
    expect(mocks.resolveNotificationsInTx).toHaveBeenCalledWith(mocks.tx, {
      targetOrganizationId: 'org-1',
      dedupeKey: 'integrator-asaas:pending-links:org-1',
      resolvedBy: null,
    });
  });
});
