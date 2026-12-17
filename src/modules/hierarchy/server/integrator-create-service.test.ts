import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { createIntegrator } from './integrator-create-service';

const GESTOR_ORG_ID = '11111111-1111-4111-8111-111111111111';
const INT_ORG_ID = '22222222-2222-4222-8222-222222222222';

const { createPartnerOrgMock, activeTx } = vi.hoisted(() => ({
  createPartnerOrgMock: vi.fn(),
  activeTx: {
    user: { findUnique: vi.fn(), create: vi.fn() },
    organization: { update: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) =>
    callback(activeTx),
  ),
}));
vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/password', () => ({ createPasswordHash: vi.fn().mockResolvedValue('hash') }));
vi.mock('@/lib/encrypt', () => ({
  encryptField: vi.fn().mockReturnValue('enc'),
  hashDocument: vi.fn().mockReturnValue('doc-hash'),
}));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn().mockReturnValue('corr-1') }));
vi.mock('./partner-organization-service', () => ({
  assertDocumentIsUnique: vi.fn().mockResolvedValue(undefined),
  createPartnerOrganization: createPartnerOrgMock,
}));

function buildSession(role: 'GESTOR' | 'SUPORTE', organizationId: string): Session {
  return {
    sessionId: 'sess-1',
    userId: 'actor-1',
    organizationId,
    role,
    scope: role,
    email: 'actor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

function setupTxMocks(managerId: string | null, inCustody: boolean) {
  activeTx.user.findUnique.mockResolvedValue(null);
  createPartnerOrgMock.mockResolvedValue({
    id: INT_ORG_ID,
    name: 'Alfa Segurança',
    managerId,
    inCustody,
    paymentFlow: 'DIRETO',
    usesAsaas: true,
  });
  activeTx.organization.update.mockResolvedValue({ id: INT_ORG_ID });
  activeTx.user.create.mockResolvedValue({
    id: 'usr-1',
    email: 'roberto@alfa.com',
    fullName: 'Roberto',
    role: 'INTEGRADOR',
  });
  activeTx.auditLog.create.mockResolvedValue({ id: 'log-1' });
}

const VALID_INPUT = {
  name: 'Alfa Segurança',
  document: '00000000000191',
  fullName: 'Roberto',
  email: 'roberto@alfa.com',
  password: 'senha-forte-123',
  settlementDay: 10,
  managerOrganizationId: null,
};

describe('createIntegrator', () => {
  it('vincula automaticamente ao Gestor e define inCustody=false quando cadastrado por GESTOR', async () => {
    setupTxMocks(GESTOR_ORG_ID, false);

    await createIntegrator(buildSession('GESTOR', GESTOR_ORG_ID), VALID_INPUT);

    expect(createPartnerOrgMock).toHaveBeenCalledWith(
      activeTx,
      expect.objectContaining({ managerId: GESTOR_ORG_ID, inCustody: false }),
    );
  });

  it('coloca em custódia (inCustody=true) quando SUPORTE cadastra sem gestor', async () => {
    setupTxMocks(null, true);

    await createIntegrator(buildSession('SUPORTE', 'sup-org-1'), VALID_INPUT);

    expect(createPartnerOrgMock).toHaveBeenCalledWith(
      activeTx,
      expect.objectContaining({ managerId: null, inCustody: true }),
    );
  });

  it('aceita payload realista de formulário enviado por GESTOR com CNPJ mascarado e campos opcionais', async () => {
    setupTxMocks(GESTOR_ORG_ID, false);

    await createIntegrator(buildSession('GESTOR', GESTOR_ORG_ID), {
      name: 'Alfa Segurança Eletrônica Ltda',
      document: '00.000.000/0001-91',
      fullName: 'Roberto Ramos',
      email: 'roberto@alfa.com',
      password: 'senha-forte-123',
      managerOrganizationId: null,
      paymentFlow: 'DIRETO',
      usesAsaas: true,
      cep: '01001-000',
      street: 'Praça da Sé',
      addressNumber: '100',
      phone: '(11) 99999-9999',
      registrationStatus: 'ATIVA',
      registrationStatusDate: '2020-01-15',
      settlementDay: '10',
    });

    expect(createPartnerOrgMock).toHaveBeenCalledWith(
      activeTx,
      expect.objectContaining({ managerId: GESTOR_ORG_ID, inCustody: false }),
    );
  });
});
