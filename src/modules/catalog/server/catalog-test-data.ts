import { Prisma } from '@prisma/client';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';

export const PRODUCT_ID = '11111111-1111-4111-8111-111111111111';
export const COMPANY_ID = '22222222-2222-4222-8222-222222222222';
export const LINK_ID = '33333333-3333-4333-8333-333333333333';
export const PARTICIPATION_ID = '44444444-4444-4444-8444-444444444444';
export const POLICY_ID = '55555555-5555-4555-8555-555555555555';
export const OTHER_COMPANY_ID = '66666666-6666-4666-8666-666666666666';
export const SERVICE_ID = '77777777-7777-4777-8777-777777777777';

export const VALID_CNPJ = '11.222.333/0001-81';
export const OPENED_AT = new Date('2026-06-01T00:00:00.000Z');
export const FUTURE_VIGENCY = '2026-12-01';

export const productRecord = {
  id: PRODUCT_ID,
  code: 'SOFT-1',
  name: 'Software Alpha',
  description: null,
  isHardware: false,
  hasComodato: false,
  comodatoMonths: null,
  active: true,
  deletedAt: null,
};

export const companyRecord = {
  id: COMPANY_ID,
  name: 'Empresa Responsável SA',
  active: true,
  deletedAt: null,
};

export function buildSession(role: UserRole = 'SUPORTE'): Session {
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

export function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed.', {
    code: 'P2002',
    clientVersion: '6.16.0',
  });
}
