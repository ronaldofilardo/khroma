import { scopeFromRole, type Session, type UserRole } from '@/server/session';

export const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const PRODUCT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const SERVICE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
export const ASSET_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

export const accountRecord = { id: ACCOUNT_ID, name: 'Conta Alpha' };

export const serviceProduct = {
  id: PRODUCT_ID,
  code: 'SOFT-1',
  name: 'Software Alpha',
  isHardware: false,
  active: true,
  licensePrices: [
    { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 100 },
  ],
};

export const hardwareProduct = {
  ...serviceProduct,
  id: PRODUCT_ID,
  code: 'HW-9',
  name: 'Roteador X',
  isHardware: true,
};

export const assetRecord = {
  id: ASSET_ID,
  description: 'Escritório — Roteador X',
  serialNumber: 'SN-001',
  status: 'LIGADO',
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

export const validInput = {
  consumerAccountId: ACCOUNT_ID,
  productId: PRODUCT_ID,
  description: 'Escritório — Roteador X',
};
