import { Prisma } from '@prisma/client';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';

export const FROZEN_NOW = new Date('2026-11-22T12:00:00.000Z');
export const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const CHARGE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const REPORT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ITEM_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

export const paymentReceived = {
  eventId: 'evt-100001',
  type: 'PAYMENT_RECEIVED',
  payment: { charge: 'asaas_sim_1', status: 'RECEIVED', value: 102 },
};

export const itemRecord = {
  id: ITEM_ID,
  productId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  description: 'Licença de software',
  status: 'LIGADO' as const,
  product: {
    code: 'SOFT-1',
    active: true,
    licensePrices: [
      { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 100 },
    ],
  },
};

export const faturableAccount = {
  id: ACCOUNT_ID,
  dueDay: 25,
  items: [itemRecord],
};

export function buildSession(role: UserRole = 'INTEGRADOR'): Session {
  return {
    sessionId: 'session-test',
    userId: 'actor-1',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'teste@khroma.app',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  };
}

export function daysAgo(days: number): Date {
  return new Date(FROZEN_NOW.getTime() - days * 86_400_000);
}

export function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed.', {
    code: 'P2002',
    clientVersion: '6.16.0',
  });
}
