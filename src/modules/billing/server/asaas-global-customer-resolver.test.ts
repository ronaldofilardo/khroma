import { describe, expect, it, vi } from 'vitest';
import { ensureGlobalAsaasCustomerForConsumer, ensureGlobalAsaasCustomerForOrg } from './asaas-global-customer-resolver';

const canSimMock = vi.hoisted(() => vi.fn().mockReturnValue(false));
const createCustMock = vi.hoisted(() => vi.fn().mockResolvedValue('cus-new'));
const decryptMock = vi.hoisted(() => vi.fn().mockReturnValue('12345678000199'));

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    organization: { findUnique: vi.fn(), update: vi.fn() },
    consumerAccount: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('./asaas-charge-creator', () => ({ canSimulateAsaasBoleto: canSimMock }));
vi.mock('./asaas-global-customer-http', () => ({
  createGlobalAsaasCustomer: createCustMock,
  decryptOptionalDocument: decryptMock,
  onlyDigits: (val?: string | null) => (val ?? '').replace(/\D/g, ''),
}));

describe('asaas-global-customer-resolver', () => {
  it('retorna null em modo simulação e lança erro sem API key em produção', async () => {
    canSimMock.mockReturnValueOnce(true);
    expect(await ensureGlobalAsaasCustomerForOrg('o-1', undefined)).toBeNull();
    canSimMock.mockReturnValueOnce(false);
    await expect(ensureGlobalAsaasCustomerForOrg('o-1', undefined)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('ensureGlobalAsaasCustomerForOrg reutiliza id existente, cria novo e rejeita ausente', async () => {
    mockTx.organization.findUnique.mockResolvedValueOnce(null);
    await expect(ensureGlobalAsaasCustomerForOrg('o-1', 'key')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.organization.findUnique.mockResolvedValueOnce({ id: 'o-1', name: 'Org', asaasCustomerId: 'cus-1' });
    expect(await ensureGlobalAsaasCustomerForOrg('o-1', 'key')).toBe('cus-1');

    mockTx.organization.findUnique.mockResolvedValueOnce({ id: 'o-1', name: 'Org', asaasCustomerId: null, documentEncrypted: 'enc', phone: '(11) 99999-0000' });
    expect(await ensureGlobalAsaasCustomerForOrg('o-1', 'key')).toBe('cus-new');
    expect(mockTx.organization.update).toHaveBeenCalledTimes(1);
  });

  it('ensureGlobalAsaasCustomerForConsumer reutiliza, rejeita doc inválido e cria novo', async () => {
    mockTx.consumerAccount.findUnique.mockResolvedValueOnce(null);
    await expect(ensureGlobalAsaasCustomerForConsumer('ca-1', 'key')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.consumerAccount.findUnique.mockResolvedValueOnce({ id: 'ca-1', name: 'Cli', asaasCustomerId: 'cus-c1' });
    expect(await ensureGlobalAsaasCustomerForConsumer('ca-1', 'key')).toBe('cus-c1');

    mockTx.consumerAccount.findUnique.mockResolvedValueOnce({ id: 'ca-1', name: 'Cli', asaasCustomerId: null, document: '123', documentEncrypted: null, email: 'a@b.com', phone: null });
    await expect(ensureGlobalAsaasCustomerForConsumer('ca-1', 'key')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    mockTx.consumerAccount.findUnique.mockResolvedValueOnce({ id: 'ca-1', name: 'Cli', asaasCustomerId: null, document: '12345678901', documentEncrypted: null, email: 'a@b.com', phone: '11999990000' });
    expect(await ensureGlobalAsaasCustomerForConsumer('ca-1', 'key')).toBe('cus-new');
  });
});
