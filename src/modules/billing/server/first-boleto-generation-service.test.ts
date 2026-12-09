import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { generateFirstBoleto } from './first-boleto-generation-service';
import { reconcileConsumerAccountCrmService } from '@/modules/contracts/server/consumer-crm-service';

vi.mock('@/modules/contracts/server/consumer-crm-service', () => ({
  lockConsumerAccount: vi.fn(),
  reconcileConsumerAccountCrmService: vi.fn(),
}));

function itemRecord(id: string, isHardware: boolean, code?: string, amount = 100) {
  return {
    id,
    productId: `prod-${id}`,
    description: isHardware ? 'Câmera IP' : 'Biometria facial',
    status: 'LIGADO' as const,
    parentItemId: null,
    equipmentKitId: null,
    deletedAt: null,
    product: {
      code: code ?? (isHardware ? 'KME-0205' : 'KMS-0107'),
      active: true,
      isHardware,
      hasComodato: isHardware,
      licensePrices: [{ validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount }],
    },
  };
}

function mockFaturableAccount() {
  harness.tx.consumerAccount.findFirst
    .mockResolvedValueOnce({ id: ACCOUNT_ID, activationSplit: true })
    .mockResolvedValueOnce({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [itemRecord('hw-1', true), itemRecord('sv-1', false)],
    });
  harness.tx.charge.count.mockResolvedValue(0);
  harness.tx.charge.create.mockResolvedValue({ id: 'charge-1', totalAmount: 100 });
  harness.tx.organization.findUnique.mockResolvedValue(null);
  harness.tx.auditLog.create.mockResolvedValue({});
}

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('generateFirstBoleto', () => {
  it('gera dois boletos quando a conta prefere separar equipamentos × serviços', async () => {
    mockFaturableAccount();

    const result = await generateFirstBoleto(buildSession(), {
      consumerAccountId: ACCOUNT_ID,
      split: true,
    });

    expect(result.charges).toHaveLength(2);
    expect(harness.tx.charge.create).toHaveBeenCalledTimes(2);
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ split: 'EQUIPAMENTO' }) }),
    );
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ split: 'SERVICO' }) }),
    );
  });

  it('gera um único boleto quando a conta não separa', async () => {
    harness.tx.consumerAccount.findFirst
      .mockResolvedValueOnce({ id: ACCOUNT_ID, activationSplit: false })
      .mockResolvedValueOnce({
        id: ACCOUNT_ID,
        dueDay: 20,
        items: [itemRecord('hw-1', true)],
      });
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-1', totalAmount: 100 });
    harness.tx.organization.findUnique.mockResolvedValue(null);
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await generateFirstBoleto(buildSession(), {
      consumerAccountId: ACCOUNT_ID,
      split: false,
    });

    expect(result.charges).toHaveLength(1);
    expect(harness.tx.charge.create).toHaveBeenCalledTimes(1);
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ split: 'UNICO' }) }),
    );
  });

  it('bloqueia quando a conta já possui cobrança em curso', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({ id: ACCOUNT_ID, activationSplit: true });
    harness.tx.charge.count.mockResolvedValue(1);

    await expect(
      generateFirstBoleto(buildSession(), { consumerAccountId: ACCOUNT_ID, split: true }),
    ).rejects.toThrow('já foi gerada');
  });

  it('reconcilia e inclui a licença CRM (KMS-0101) no total do 1º boleto', async () => {
    harness.tx.consumerAccount.findFirst
      .mockResolvedValueOnce({ id: ACCOUNT_ID, activationSplit: false })
      .mockResolvedValueOnce({
        id: ACCOUNT_ID,
        dueDay: 16,
        items: [itemRecord('crm-1', false, 'KMS-0101', 39), itemRecord('sv-1', false, 'KMS-0107', 139)],
      });
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-1', totalAmount: 178 });
    harness.tx.organization.findUnique.mockResolvedValue(null);
    harness.tx.auditLog.create.mockResolvedValue({});

    await generateFirstBoleto(buildSession(), { consumerAccountId: ACCOUNT_ID, split: false });

    expect(reconcileConsumerAccountCrmService).toHaveBeenCalledWith(
      harness.tx,
      expect.objectContaining({ organizationId: 'org-1' }),
      ACCOUNT_ID,
      FROZEN_NOW,
    );
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalAmount: 178 }) }),
    );
  });
});
