import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/errors';

const mocks = vi.hoisted(() => ({
  leadFindUnique: vi.fn(),
  leadUpdateMany: vi.fn(),
  leadEventCreate: vi.fn(),
  resolveLeadNotifications: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/modules/leads/server/lead-notification-hooks', () => ({
  resolveLeadNotifications: mocks.resolveLeadNotifications,
}));

import { convertLeadOnAccountCreation } from './consumer-account-lead-convert';

const session: Session = {
  sessionId: 'sess-1',
  userId: 'user-int-1',
  email: 'int@khroma.test',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  organizationId: 'org-int-1',
  expiresAt: new Date('2027-01-01T00:00:00Z'),
};

const tx = {
  lead: { findUnique: mocks.leadFindUnique, updateMany: mocks.leadUpdateMany },
  leadEvent: { create: mocks.leadEventCreate },
} as unknown as TenantTransaction;

const baseInput = {
  leadId: 'lead-1',
  consumerAccountId: 'acc-1',
  consumerAccountName: 'Condomínio Solar',
  maskedDocument: '***.***.***-00',
  hasInitialProduct: true,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('convertLeadOnAccountCreation', () => {
  it('lança NotFoundError quando o lead não existe', async () => {
    mocks.leadFindUnique.mockResolvedValue(null);
    await expect(convertLeadOnAccountCreation(tx, session, baseInput)).rejects.toThrow(NotFoundError);
    expect(mocks.leadUpdateMany).not.toHaveBeenCalled();
  });

  it('lança ForbiddenError quando o lead pertence a outra organização (anti-IDOR)', async () => {
    mocks.leadFindUnique.mockResolvedValue({ id: 'lead-1', status: 'ASSIGNED', assignedOrgId: 'org-int-2' });
    await expect(convertLeadOnAccountCreation(tx, session, baseInput)).rejects.toThrow(ForbiddenError);
    expect(mocks.leadUpdateMany).not.toHaveBeenCalled();
  });

  it.each(['NEW', 'UNROUTED', 'CONVERTED', 'DISCARDED', 'DUPLICATE'] as const)(
    'lança ConflictError quando o lead está em status %s',
    async (status) => {
      mocks.leadFindUnique.mockResolvedValue({ id: 'lead-1', status, assignedOrgId: 'org-int-1' });
      await expect(convertLeadOnAccountCreation(tx, session, baseInput)).rejects.toThrow(ConflictError);
      expect(mocks.leadUpdateMany).not.toHaveBeenCalled();
    },
  );

  it('lança ConflictError quando updateMany retorna count 0 (corrida concorrente)', async () => {
    mocks.leadFindUnique.mockResolvedValue({ id: 'lead-1', status: 'ASSIGNED', assignedOrgId: 'org-int-1' });
    mocks.leadUpdateMany.mockResolvedValue({ count: 0 });
    await expect(convertLeadOnAccountCreation(tx, session, baseInput)).rejects.toThrow(ConflictError);
    expect(mocks.leadEventCreate).not.toHaveBeenCalled();
    expect(mocks.resolveLeadNotifications).not.toHaveBeenCalled();
  });

  it('converte lead atomicamente, grava LeadEvent e resolve notificações', async () => {
    mocks.leadFindUnique.mockResolvedValue({ id: 'lead-1', status: 'ASSIGNED', assignedOrgId: 'org-int-1' });
    mocks.leadUpdateMany.mockResolvedValue({ count: 1 });
    await convertLeadOnAccountCreation(tx, session, baseInput);
    expect(mocks.leadUpdateMany).toHaveBeenCalledWith({
      where: { id: 'lead-1', assignedOrgId: 'org-int-1', status: 'ASSIGNED' },
      data: { status: 'CONVERTED' },
    });
    expect(mocks.leadEventCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ leadId: 'lead-1', action: 'CONVERTED_TO_CONSUMER_ACCOUNT', actorId: 'user-int-1' }),
    });
    expect(mocks.resolveLeadNotifications).toHaveBeenCalledWith(tx, {
      leadId: 'lead-1', assignedOrgId: 'org-int-1', actorId: 'user-int-1',
    });
  });
});
