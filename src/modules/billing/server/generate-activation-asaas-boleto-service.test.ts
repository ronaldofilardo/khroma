import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mockFindFirst = vi.fn();
const mockUpdateMany = vi.fn();
const mockRecordAudit = vi.fn();
const mockEnsureCustomer = vi.fn();
const mockCreateBoleto = vi.fn();

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(async (_session: Session, _perm: string, fn: (tx: unknown) => Promise<unknown>) =>
    fn({ charge: { findFirst: mockFindFirst, updateMany: mockUpdateMany } }),
  ),
}));
vi.mock('@/server/audit', () => ({ recordAudit: (...args: unknown[]) => mockRecordAudit(...args) }));
vi.mock('@/modules/billing/server/asaas-global-customer-resolver', () => ({
  ensureGlobalAsaasCustomerForOrg: (...args: unknown[]) => mockEnsureCustomer(...args),
}));
vi.mock('@/modules/billing/server/asaas-charge-creator', () => ({
  createAsaasBoletoWithDetails: (...args: unknown[]) => mockCreateBoleto(...args),
}));

import { generateActivationAsaasBoleto } from './generate-activation-asaas-boleto-service';

const CHARGE_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const USER_ID = '33333333-3333-4333-8333-333333333333';

const integratorSession = {
  userId: USER_ID,
  organizationId: ORG_ID,
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
} as unknown as Session;

const baseCharge = {
  id: CHARGE_ID,
  organizationId: ORG_ID,
  status: 'EMITIDA',
  channel: 'ASAAS',
  totalAmount: '307.00',
  dueDate: new Date('2027-01-10T23:59:59.000Z'),
  boletoSentAt: new Date('2026-12-23T12:00:00.000Z'),
  boletoReference: 'hfhdhdhd',
  asaasChargeId: null,
  asaasInvoiceUrl: null,
};

describe('generateActivationAsaasBoleto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnsureCustomer.mockResolvedValue('cus_123');
    mockCreateBoleto.mockResolvedValue({
      id: 'pay_999',
      invoiceUrl: 'https://www.asaas.com/i/999',
      bankSlipUrl: 'https://www.asaas.com/b/pdf/999',
    });
    mockUpdateMany.mockResolvedValue({ count: 1 });
  });

  it('gera boleto no Asaas global e audita com session.userId', async () => {
    mockFindFirst.mockResolvedValueOnce(baseCharge);
    const result = await generateActivationAsaasBoleto(integratorSession, { chargeId: CHARGE_ID });

    expect(result).toEqual({
      chargeId: CHARGE_ID,
      asaasChargeId: 'pay_999',
      asaasInvoiceUrl: 'https://www.asaas.com/b/pdf/999',
      alreadyGenerated: false,
    });
    expect(mockEnsureCustomer).toHaveBeenCalledWith(ORG_ID);
    expect(mockRecordAudit).toHaveBeenCalledWith(
      expect.anything(),
      USER_ID,
      ORG_ID,
      expect.objectContaining({ action: 'GENERATE_ACTIVATION_ASAAS_BOLETO', entityId: CHARGE_ID }),
    );
  });

  it('é idempotente quando asaasChargeId já existe', async () => {
    mockFindFirst.mockResolvedValueOnce({
      ...baseCharge,
      asaasChargeId: 'pay_existing',
      asaasInvoiceUrl: 'https://www.asaas.com/b/pdf/existing',
    });

    const result = await generateActivationAsaasBoleto(integratorSession, { chargeId: CHARGE_ID });

    expect(result.alreadyGenerated).toBe(true);
    expect(result.asaasChargeId).toBe('pay_existing');
    expect(mockCreateBoleto).not.toHaveBeenCalled();
  });

  it('audita boleto órfão quando corrida faz updateMany retornar count 0', async () => {
    mockFindFirst
      .mockResolvedValueOnce(baseCharge)
      .mockResolvedValueOnce({ asaasChargeId: 'pay_winner', asaasInvoiceUrl: 'https://www.asaas.com/b/winner' });
    mockUpdateMany.mockResolvedValueOnce({ count: 0 });

    const result = await generateActivationAsaasBoleto(integratorSession, { chargeId: CHARGE_ID });

    expect(result.alreadyGenerated).toBe(true);
    expect(result.asaasChargeId).toBe('pay_winner');
    expect(mockRecordAudit).toHaveBeenCalledWith(
      expect.anything(),
      USER_ID,
      ORG_ID,
      expect.objectContaining({ action: 'ORPHAN_ACTIVATION_ASAAS_BOLETO' }),
    );
  });

  it('rejeita cobrança sem envio prévio de boleto pelo SUPORTE', async () => {
    mockFindFirst.mockResolvedValueOnce({ ...baseCharge, boletoSentAt: null });

    await expect(
      generateActivationAsaasBoleto(integratorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrow('Aguardando o envio do boleto pelo SUPORTE.');
    expect(mockCreateBoleto).not.toHaveBeenCalled();
  });

  it('rejeita valor inválido antes de chamar o Asaas', async () => {
    mockFindFirst.mockResolvedValueOnce({ ...baseCharge, totalAmount: '0.00' });

    await expect(
      generateActivationAsaasBoleto(integratorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrow('Valor da cobrança inválido');
    expect(mockCreateBoleto).not.toHaveBeenCalled();
  });
});
