import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError, NotFoundError } from '@/server/errors';

const txMock = {
  consumerAccount: { findFirst: vi.fn(), update: vi.fn() },
  integratorAsaasCustomer: { deleteMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));
const decryptMock = vi.hoisted(() => vi.fn((stored: string) => stored.replace(/^enc:/, '')));
vi.mock('@/lib/encrypt', () => ({
  encryptField: vi.fn((plain: string) => `enc:${plain}`),
  decryptField: decryptMock,
  hashDocument: vi.fn((doc: string) => `hash:${doc.replace(/\D/g, '')}`),
}));

import { updateConsumerAccount } from './consumer-account-update-service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const ACC_ID = '33333333-3333-4333-8333-333333333333';

const integratorSession: Session = {
  sessionId: 's1', userId: 'u1', organizationId: ORG_ID, role: 'INTEGRADOR', scope: 'INTEGRADOR',
  email: 'int@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};
const employeeSession: Session = { ...integratorSession, role: 'FUNCIONARIO' };

const currentAccount = {
  id: ACC_ID, organizationId: ORG_ID, name: 'Empresa Antiga', kind: 'EMPRESA', personType: 'PJ',
  document: '11222333000181', documentEncrypted: 'enc:11222333000181', documentHash: 'hash:11222333000181',
  cep: '01310-100', addressNumber: '100', phone: '11999998888', email: 'antigo@empresa.com',
  responsibleName: 'Maria Silva', responsibleCpf: '12345678901', responsibleCpfEncrypted: 'enc:12345678901',
  responsibleEmail: 'maria@empresa.com', responsiblePhone: '11988887777', responsibleRole: 'Diretora',
};

describe('updateConsumerAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.consumerAccount.findFirst.mockResolvedValue(currentAccount);
    txMock.consumerAccount.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      ...currentAccount, ...data,
    }));
  });

  it('atualiza PJ -> PF zerando responsável, invalida vínculo Asaas e mascara AuditLog', async () => {
    await updateConsumerAccount(integratorSession, {
      accountId: ACC_ID, name: 'João Souza', kind: 'RESIDENCIA',
      document: '987.654.321-00', cep: '01310-200', addressNumber: '250',
      phone: '11977776666', email: 'joao@cliente.com',
    });

    expect(txMock.integratorAsaasCustomer.deleteMany).toHaveBeenCalledWith({
      where: { organizationId: ORG_ID, consumerAccountId: ACC_ID },
    });
    expect(txMock.consumerAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          personType: 'PF',
          responsibleName: null,
          responsibleCpfEncrypted: null,
          responsibleCpfHash: null,
          documentHash: 'hash:98765432100',
        }),
      }),
    );
    const auditCall = txMock.auditLog.create.mock.calls[0]?.[0]?.data;
    expect(auditCall.action).toBe('UPDATE_CONSUMER_ACCOUNT');
    expect(JSON.stringify(auditCall)).not.toContain('987.654.321-00');
    expect(JSON.stringify(auditCall)).not.toContain('joao@cliente.com');
    expect(JSON.stringify(auditCall)).not.toContain('11977776666');
  });

  it('não remove vínculo Asaas quando documentHash permanece igual', async () => {
    await updateConsumerAccount(integratorSession, {
      accountId: ACC_ID, name: 'Empresa Atualizada', kind: 'EMPRESA',
      document: '11.222.333/0001-81', cep: '01310-100', addressNumber: '120',
      phone: '11999998888', email: 'novo@empresa.com',
      responsibleName: 'Maria Silva', responsibleCpf: '12345678901',
      responsibleEmail: 'maria@empresa.com', responsiblePhone: '11988887777', responsibleRole: 'Diretora',
    });
    expect(txMock.integratorAsaasCustomer.deleteMany).not.toHaveBeenCalled();
  });

  it('usa fallback seguro se documentEncrypted existente estiver corrompido', async () => {
    decryptMock.mockImplementationOnce(() => {
      throw new Error('bad cipher');
    });
    txMock.consumerAccount.findFirst.mockResolvedValue({ ...currentAccount, documentEncrypted: 'corrupted' });
    await expect(
      updateConsumerAccount(integratorSession, {
        accountId: ACC_ID, name: 'João Souza', kind: 'RESIDENCIA', document: '98765432100',
      }),
    ).resolves.toBeDefined();
  });

  it('recusa FUNCIONARIO (ForbiddenError) e cliente fora do tenant (NotFoundError)', async () => {
    await expect(
      updateConsumerAccount(employeeSession, { accountId: ACC_ID, name: 'Teste', kind: 'RESIDENCIA' }),
    ).rejects.toThrow(ForbiddenError);

    txMock.consumerAccount.findFirst.mockResolvedValue(null);
    await expect(
      updateConsumerAccount(integratorSession, { accountId: ACC_ID, name: 'Teste', kind: 'RESIDENCIA' }),
    ).rejects.toThrow(NotFoundError);
  });
});
